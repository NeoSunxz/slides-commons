// deck-export-pdf.mjs: tiny PDF helpers for deck-export.mjs (zero dependencies).
//   mergePdfs(buffers)   joins single-page PDFs written by Chrome (classic xref, no object streams) into one file;
//                        returns null when an input uses a structure it does not understand (caller falls back).
//   imagePdf(pages)      one JPEG per page (the fallback when a deck cannot be printed slide by slide).
//   pdfStats(buf)        page count and how many pages contain text-showing operators (selectable text).

import zlib from 'node:zlib';

const PAGE_RE = /\/Type\s*\/Page(?![\w])/;

function parseObjects(buf) {
  const s = buf.toString('latin1');
  const objs = [];
  const head = /(\d+)\s+(\d+)\s+obj\b/g;
  let m;
  let pos = 0;
  while ((head.lastIndex = pos, m = head.exec(s))) {
    const start = head.lastIndex;
    const endobj = s.indexOf('endobj', start);
    if (endobj < 0) return null;
    const sk = s.indexOf('stream', start);
    let dict, stream = null, next;
    if (sk >= 0 && sk < endobj && /^\r?\n/.test(s.slice(sk + 6, sk + 8)) && /\>\>\s*$/.test(s.slice(start, sk))) {
      dict = s.slice(start, sk);
      const bodyStart = sk + 6 + (s[sk + 6] === '\r' ? 2 : 1);
      const lm = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
      let end;
      if (lm) end = bodyStart + Number(lm[1]);
      else { end = s.indexOf('endstream', bodyStart); if (end < 0) return null; if (s[end - 1] === '\n') end--; if (s[end - 1] === '\r') end--; }
      stream = buf.subarray(bodyStart, end);
      const es = s.indexOf('endstream', end);
      const eo = s.indexOf('endobj', es);
      if (es < 0 || eo < 0) return null;
      next = eo + 6;
    } else { dict = s.slice(start, endobj); next = endobj + 6; }
    objs.push({ num: Number(m[1]), dict, stream });
    pos = next;
  }
  return objs;
}

export function mergePdfs(buffers) {
  const outObjs = [];
  const pageNums = [];
  let base = 2; // 1 = Catalog, 2 = Pages
  for (const buf of buffers) {
    const objs = parseObjects(buf);
    if (!objs || !objs.length) return null;
    let max = 0;
    for (const o of objs) {
      if (/\/Type\s*\/(ObjStm|XRef)/.test(o.dict)) return null;
      max = Math.max(max, o.num);
    }
    for (const o of objs) {
      if (/\/Type\s*\/(Catalog|Pages)(?![\w])/.test(o.dict) && !PAGE_RE.test(o.dict)) continue;
      let dict = o.dict.replace(/(\d+)\s+(\d+)\s+R\b/g, (m0, n) => `${Number(n) + base} 0 R`);
      if (PAGE_RE.test(o.dict)) { dict = dict.replace(/\/Parent\s+\d+\s+0\s+R/, '/Parent 2 0 R'); pageNums.push(o.num + base); }
      outObjs.push({ num: o.num + base, dict, stream: o.stream });
    }
    base += max;
  }
  if (!pageNums.length) return null;
  const chunks = [Buffer.from('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  const offsets = new Map();
  let off = chunks[0].length;
  const push = (b) => { chunks.push(b); off += b.length; };
  const put = (num, dict, stream) => {
    offsets.set(num, off);
    push(Buffer.from(`${num} 0 obj`, 'latin1'));
    push(Buffer.from(dict.startsWith('\n') || dict.startsWith(' ') || dict.startsWith('<') ? dict : ' ' + dict, 'latin1'));
    if (stream) { push(Buffer.from('stream\n', 'latin1')); push(stream); push(Buffer.from('\nendstream', 'latin1')); }
    push(Buffer.from('\nendobj\n', 'latin1'));
  };
  put(1, '<< /Type /Catalog /Pages 2 0 R >>');
  put(2, `<< /Type /Pages /Kids [${pageNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageNums.length} >>`);
  for (const o of outObjs) put(o.num, o.dict, o.stream);
  const size = Math.max(...offsets.keys()) + 1;
  const xref = off;
  let x = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let i = 1; i < size; i++) x += offsets.has(i) ? `${String(offsets.get(i)).padStart(10, '0')} 00000 n \n` : '0000000000 65535 f \n';
  x += `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  push(Buffer.from(x, 'latin1'));
  return Buffer.concat(chunks);
}

// pages: [{ jpeg: Buffer, w, h (px of the picture), wpt, hpt (page size in points) }]
export function imagePdf(pages) {
  const parts = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  const offsets = [];
  let off = parts[0].length;
  const add = (num, body, stream) => {
    offsets[num] = off;
    const head = Buffer.from(`${num} 0 obj\n${body}\n`, 'latin1');
    const bufs = [head];
    if (stream) bufs.push(Buffer.from('stream\n', 'latin1'), stream, Buffer.from('\nendstream\n', 'latin1'));
    bufs.push(Buffer.from('endobj\n', 'latin1'));
    for (const b of bufs) { parts.push(b); off += b.length; }
  };
  const n = pages.length;
  add(1, '<< /Type /Catalog /Pages 2 0 R >>');
  add(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${n} >>`);
  pages.forEach((p, i) => {
    const pg = 3 + i * 3;
    add(pg, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.wpt} ${p.hpt}] /Resources << /XObject << /Im0 ${pg + 1} 0 R >> >> /Contents ${pg + 2} 0 R >>`);
    add(pg + 1, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
    const content = Buffer.from(`q ${p.wpt} 0 0 ${p.hpt} 0 0 cm /Im0 Do Q`, 'latin1');
    add(pg + 2, `<< /Length ${content.length} >>`, content);
  });
  const size = 3 + n * 3;
  let x = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let i = 1; i < size; i++) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  x += `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${off}\n%%EOF\n`;
  parts.push(Buffer.from(x, 'latin1'));
  return Buffer.concat(parts);
}

// Page count and number of pages with text-showing operators (Tj / TJ) in their content streams.
export function pdfStats(buf) {
  const objs = parseObjects(buf);
  if (!objs) return null;
  const byNum = new Map(objs.map((o) => [o.num, o]));
  const pages = objs.filter((o) => PAGE_RE.test(o.dict));
  let withText = 0;
  const textOf = new Map();
  const hasText = (o) => {
    if (!o.stream) return false;
    if (textOf.has(o.num)) return textOf.get(o.num);
    let data = o.stream, ok = false;
    if (/FlateDecode/.test(o.dict)) { try { data = zlib.inflateSync(o.stream); } catch { data = null; } }
    if (data && !/\/Subtype\s*\/Image/.test(o.dict)) ok = /\bT[jJ]\b/.test(data.toString('latin1'));
    textOf.set(o.num, ok);
    return ok;
  };
  for (const pg of pages) {
    // everything reachable from the page (content streams, form XObjects, resource dictionaries), without going up to /Parent
    const seen = new Set([pg.num]);
    const todo = [pg];
    let text = false;
    while (todo.length && !text) {
      const o = todo.pop();
      const dict = o === pg ? o.dict.replace(/\/Parent\s+\d+\s+0\s+R/, '') : o.dict;
      if (hasText(o)) { text = true; break; }
      for (const r of dict.matchAll(/(\d+)\s+\d+\s+R/g)) {
        const n = Number(r[1]);
        if (seen.has(n) || !byNum.has(n)) continue;
        seen.add(n);
        const t = byNum.get(n);
        if (/\/Type\s*\/(Pages|Catalog)(?![\w])/.test(t.dict) && !PAGE_RE.test(t.dict)) continue;
        if (PAGE_RE.test(t.dict)) continue;
        todo.push(t);
      }
    }
    if (text) withText++;
  }
  return { pages: pages.length, withText };
}
