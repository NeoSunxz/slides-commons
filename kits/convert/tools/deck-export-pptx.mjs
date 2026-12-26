// deck-export-pptx.mjs: zero-dependency .pptx (PresentationML) writer, ZIP writer/reader and package self-check.
// Part of deck-export.mjs (same folder; ship them together). Node 22+, no npm packages.
//
// buildPptx(deck)  -> { buffer }      deck = { title, w, h, slides: [slide], images: Map(name -> { data, ext, w, h }) }
// checkPptx(buf)   -> { errors, warnings, slides: [text], notes: [text], stats }   (reads the written file back)
//
// Units: 1 CSS px = 1 pt = 12700 EMU, so a 1920x1080 slide is 24384000 x 13716000 EMU (OOXML limit 51206400).

import zlib from 'node:zlib';

export const EMU = 12700;
export const MAX_SLIDE_EMU = 51206400;
export const MIN_SLIDE_EMU = 914400;
const emu = (px) => Math.round(px * EMU);

// ---------------------------------------------------------------------------------------------------------------
// XML helpers
// ---------------------------------------------------------------------------------------------------------------

// Strip characters XML 1.0 cannot carry (control characters, lone surrogates, U+FFFE/FFFF), then escape.
export function clean(s) {
  s = String(s ?? '');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { out += s[i] + s[i + 1]; i++; }
      continue;
    }
    if (c >= 0xdc00 && c <= 0xdfff) continue;
    if (c === 9 || c === 10 || c === 13 || (c >= 0x20 && c !== 0xfffe && c !== 0xffff)) out += s[i];
  }
  return out;
}
export const esc = (s) => clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => ` ${k}="${esc(v === true ? 1 : v)}"`).join('');
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const hex6 = (c) => (/^[0-9a-fA-F]{6}$/.test(c ?? '') ? c.toUpperCase() : '000000');
const alphaPct = (a) => Math.max(0, Math.min(100000, Math.round((a ?? 1) * 100000)));
const clr = (color, alpha) => (alpha !== undefined && alpha !== null && alpha < 0.999 ? `<a:srgbClr val="${hex6(color)}"><a:alpha val="${alphaPct(alpha)}"/></a:srgbClr>` : `<a:srgbClr val="${hex6(color)}"/>`);
const solid = (color, alpha) => `<a:solidFill>${clr(color, alpha)}</a:solidFill>`;

// ---------------------------------------------------------------------------------------------------------------
// ZIP (store/deflate; deterministic) and reader
// ---------------------------------------------------------------------------------------------------------------

const crc32 = zlib.crc32 ?? (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
})();

// SOURCE_DATE_EPOCH if set (clamped to the DOS range), else 1980-01-01 UTC: the file bytes do not depend on the clock.
export function fixedDate() {
  const min = Date.UTC(1980, 0, 1), max = Date.UTC(2107, 11, 31, 23, 59, 58);
  const e = Number(process.env.SOURCE_DATE_EPOCH);
  if (process.env.SOURCE_DATE_EPOCH && Number.isFinite(e)) return new Date(Math.min(max, Math.max(min, e * 1000)));
  return new Date(min);
}

export function makeZip(entries, mtime = fixedDate()) {
  const time = (mtime.getUTCHours() << 11) | (mtime.getUTCMinutes() << 5) | (mtime.getUTCSeconds() >> 1);
  const date = ((mtime.getUTCFullYear() - 1980) << 9) | ((mtime.getUTCMonth() + 1) << 5) | mtime.getUTCDate();
  const locals = [], centrals = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data, 'utf8');
    const crc = crc32(raw);
    let method = 0, body = raw;
    if (raw.length) {
      const d = zlib.deflateRawSync(raw, { level: 9 });
      if (d.length < raw.length) { method = 8; body = d; }
    }
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, name, body);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);
    offset += lh.length + name.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

// Reads a zip through its central directory. Returns { entries: Map(name -> { data, crcOk, method }), problems: [] }.
export function readZip(buf) {
  const problems = [];
  const entries = new Map();
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return { entries, problems: ['not a zip file (no end-of-central-directory record)'] };
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) { problems.push('corrupt central directory'); break; }
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    const lnlen = buf.readUInt16LE(off + 26), lxlen = buf.readUInt16LE(off + 28);
    const body = buf.subarray(off + 30 + lnlen + lxlen, off + 30 + lnlen + lxlen + csize);
    let data;
    try { data = method === 8 ? zlib.inflateRawSync(body) : body; } catch (e) { problems.push(`${name}: cannot inflate`); continue; }
    if (entries.has(name)) problems.push(`duplicate zip entry ${name}`);
    entries.set(name, { data, crcOk: crc32(data) === crc, method });
  }
  return { entries, problems };
}

// ---------------------------------------------------------------------------------------------------------------
// Fixed parts: theme, master, layout, notes master
// ---------------------------------------------------------------------------------------------------------------

function themeXml(name, major, minor) {
  const ln = (w) => `<a:ln w="${w}" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/><a:miter lim="800000"/></a:ln>`;
  const font = (tag, f) => `<a:${tag}><a:latin typeface="${esc(f)}"/><a:ea typeface=""/><a:cs typeface=""/></a:${tag}>`;
  return `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${esc(name)}"><a:themeElements><a:clrScheme name="Office"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="44546A"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4><a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Office">${font('majorFont', major)}${font('minorFont', minor)}</a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst>${ln(6350)}${ln(12700)}${ln(19050)}</a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;
}

const GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const CLRMAP = 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';
const lvl = (n, sz) => `<a:lvl${n}pPr marL="${(n - 1) * 457200}" algn="l" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:defRPr sz="${sz}" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${n}pPr>`;

const masterXml = () => `${XML}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMap ${CLRMAP}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle>${lvl(1, 4400)}</p:titleStyle><p:bodyStyle>${lvl(1, 2800)}</p:bodyStyle><p:otherStyle><a:defPPr><a:defRPr lang="en-US"/></a:defPPr>${lvl(1, 1800)}</p:otherStyle></p:txStyles></p:sldMaster>`;
const layoutXml = () => `${XML}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

function notesMasterXml(w, h) {
  const imgW = 5486400, imgH = Math.round(imgW * h / w);
  return `${XML}<p:notesMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GRP}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="1143000"/><a:ext cx="${imgW}" cy="${imgH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></p:spPr></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="3"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr vert="horz" lIns="91440" tIns="45720" rIns="91440" bIns="45720" rtlCol="0"/><a:lstStyle/><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="en-US"/><a:t>Click to edit Master text styles</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMap ${CLRMAP}/><p:notesStyle>${lvl(1, 1200)}</p:notesStyle></p:notesMaster>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------------------------------------------

const ALIGN = { left: 'l', start: 'l', right: 'r', end: 'r', center: 'ctr', justify: 'just' };

function rPrXml(r, tag, ctx) {
  const sz = Math.max(100, Math.min(400000, Math.round((r.sz ?? 18) * 100)));
  const a = { lang: r.lang || 'en-US', sz, b: r.b ? 1 : undefined, i: r.i ? 1 : undefined, u: r.u ? 'sng' : undefined, strike: r.strike ? 'sngStrike' : undefined, spc: r.spc ? Math.round(r.spc * 100) : undefined, dirty: 0 };
  let inner = '';
  if (r.color) inner += solid(r.color, r.alpha);
  if (r.latin) inner += `<a:latin typeface="${esc(r.latin)}"/>`;
  if (r.ea) inner += `<a:ea typeface="${esc(r.ea)}"/>`;
  if (r.cs || r.latin) inner += `<a:cs typeface="${esc(r.cs || r.latin)}"/>`;
  if (r.href && ctx) {
    const id = ctx.link(r.href);
    inner += `<a:hlinkClick r:id="${id}"><a:extLst><a:ext uri="{A12FA001-AC4F-418D-AE19-62706E023703}"><ahyp:hlinkClr xmlns:ahyp="http://schemas.microsoft.com/office/drawing/2018/hyperlinkcolor" val="tx"/></a:ext></a:extLst></a:hlinkClick>`;
  }
  return inner ? `<a:${tag}${attrs(a)}>${inner}</a:${tag}>` : `<a:${tag}${attrs(a)}/>`;
}

// para = { align, lnPts, spcBefPts, marL, indent, bullet: {kind:'char',char,color,font}|{kind:'num',scheme,start,color}|null, runs: [...], endSz }
export function paraXml(para, ctx) {
  const pa = { algn: ALIGN[para.align] ?? 'l', marL: para.marL ? emu(para.marL) : undefined, indent: para.indent ? emu(para.indent) : undefined };
  let pPr = '';
  if (para.lnPts) pPr += `<a:lnSpc><a:spcPts val="${Math.max(100, Math.min(1584000, Math.round(para.lnPts * 100)))}"/></a:lnSpc>`;
  pPr += `<a:spcBef><a:spcPts val="${Math.max(0, Math.round((para.spcBefPts ?? 0) * 100))}"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft>`;
  const b = para.bullet;
  if (b?.kind === 'char') pPr += `${b.color ? `<a:buClr>${clr(b.color, b.alpha)}</a:buClr>` : ''}<a:buFont typeface="${esc(b.font || 'Arial')}"/><a:buChar char="${esc(b.char)}"/>`;
  else if (b?.kind === 'num') pPr += `${b.color ? `<a:buClr>${clr(b.color, b.alpha)}</a:buClr>` : ''}<a:buFont typeface="+mj-lt"/><a:buAutoNum type="${esc(b.scheme)}"${b.start > 1 ? ` startAt="${Math.min(32767, Math.round(b.start))}"` : ''}/>`;
  else pPr += '<a:buNone/>';
  const runs = (para.runs ?? []).filter((r) => r.t !== '' && r.t != null).map((r) => `<a:r>${rPrXml(r, 'rPr', ctx)}<a:t>${esc(r.t)}</a:t></a:r>`).join('');
  const maxSz = Math.max(0, ...(para.runs ?? []).map((r) => r.sz ?? 0));
  const last = (para.runs ?? [])[(para.runs ?? []).length - 1];
  const end = last ? rPrXml({ ...last, sz: maxSz || last.sz, href: null, color: last.color }, 'endParaRPr', null) : '<a:endParaRPr lang="en-US" dirty="0"/>';
  return `<a:p><a:pPr${attrs(pa)}>${pPr}</a:pPr>${runs}${end}</a:p>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------------------------------------------

const xfrm = (it, tag = 'a:xfrm') => `<${tag}><a:off x="${emu(it.x)}" y="${emu(it.y)}"/><a:ext cx="${Math.max(0, emu(it.w))}" cy="${Math.max(0, emu(it.h))}"/></${tag}>`;
const DASH = { dashed: 'dash', dotted: 'sysDot', dash: 'dash', dot: 'sysDot' };
const lnXml = (l, tag = 'a:ln') => (l && l.w > 0 ? `<${tag} w="${Math.max(1, emu(l.w))}">${solid(l.color, l.alpha)}${DASH[l.style] ? `<a:prstDash val="${DASH[l.style]}"/>` : ''}</${tag}>` : `<${tag}><a:noFill/></${tag}>`);

function shadowXml(s) {
  if (!s) return '';
  const dist = Math.hypot(s.x, s.y);
  const dir = ((Math.atan2(s.y, s.x) * 180 / Math.PI) + 360) % 360;
  return `<a:effectLst><a:outerShdw blurRad="${emu(s.blur)}" dist="${emu(dist)}" dir="${Math.round(dir * 60000) % 21600000}" algn="ctr" rotWithShape="0">${clr(s.color, s.alpha)}</a:outerShdw></a:effectLst>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Slide
// ---------------------------------------------------------------------------------------------------------------

function slideXml(slide, ctx) {
  let nextId = 2;
  const id = () => nextId++;
  const out = [];
  const pic = (it, name) => {
    const rid = ctx.image(it.img);
    const n = id();
    return `<p:pic><p:nvPicPr><p:cNvPr id="${n}" name="${esc(name ?? it.name ?? `Picture ${n}`)}"${it.descr ? ` descr="${esc(it.descr)}"` : ''}/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(it)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
  };
  if (slide.bgPic) out.push(pic(slide.bgPic, 'Slide picture'));
  for (const it of slide.items ?? []) {
    const n = () => id();
    if (it.kind === 'pic') out.push(pic(it));
    else if (it.kind === 'text') {
      const k = n();
      out.push(`<p:sp><p:nvSpPr><p:cNvPr id="${k}" name="${esc(it.name ?? `Text ${k}`)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(it)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="${it.wrap === 'none' ? 'none' : 'square'}" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="${it.anchor ?? 'ctr'}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${(it.paras ?? []).map((p) => paraXml(p, ctx)).join('')}</p:txBody></p:sp>`);
    } else if (it.kind === 'shape') {
      const k = n();
      const geom = it.geom === 'roundRect' ? `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${Math.max(0, Math.min(50000, Math.round(it.adj ?? 16667)))}"/></a:avLst></a:prstGeom>` : `<a:prstGeom prst="${it.geom === 'ellipse' ? 'ellipse' : 'rect'}"><a:avLst/></a:prstGeom>`;
      out.push(`<p:sp><p:nvSpPr><p:cNvPr id="${k}" name="${esc(it.name ?? `Shape ${k}`)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(it)}${geom}${it.fill ? solid(it.fill.color, it.fill.alpha) : '<a:noFill/>'}${lnXml(it.line)}${shadowXml(it.shadow)}</p:spPr></p:sp>`);
    } else if (it.kind === 'line') {
      const k = n();
      out.push(`<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${k}" name="${esc(it.name ?? `Line ${k}`)}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr>${xfrm(it)}<a:prstGeom prst="line"><a:avLst/></a:prstGeom>${lnXml(it.line)}</p:spPr></p:cxnSp>`);
    } else if (it.kind === 'table') {
      out.push(tableXml(it, ctx, n()));
    }
  }
  const bg = slide.bg ? `<p:bg><p:bgPr>${solid(slide.bg.color, slide.bg.alpha)}<a:effectLst/></p:bgPr></p:bg>` : '';
  return `${XML}<p:sld ${NS}><p:cSld>${bg}<p:spTree>${GRP}${out.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

function tableXml(t, ctx, idn) {
  const cellXml = (c) => {
    if (c.hMerge || c.vMerge) {
      return `<a:tc${attrs({ hMerge: c.hMerge ? 1 : undefined, vMerge: c.vMerge ? 1 : undefined })}><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US" dirty="0"/></a:p></a:txBody><a:tcPr/></a:tc>`;
    }
    const m = c.mar ?? { l: 0, r: 0, t: 0, b: 0 };
    const side = (tag, b) => (b && b.w > 0 ? lnXml(b, tag) : `<${tag} w="0"><a:noFill/></${tag}>`);
    const bd = c.borders ?? {};
    const paras = (c.paras && c.paras.length ? c.paras : [{ runs: [] }]).map((p) => paraXml(p, ctx)).join('');
    return `<a:tc${attrs({ gridSpan: c.cs > 1 ? c.cs : undefined, rowSpan: c.rs > 1 ? c.rs : undefined })}><a:txBody><a:bodyPr/><a:lstStyle/>${paras}</a:txBody><a:tcPr${attrs({ marL: emu(m.l), marR: emu(m.r), marT: emu(m.t), marB: emu(m.b), anchor: c.anchor ?? 't' })}>${side('a:lnL', bd.l)}${side('a:lnR', bd.r)}${side('a:lnT', bd.t)}${side('a:lnB', bd.b)}${c.fill ? solid(c.fill.color, c.fill.alpha) : '<a:noFill/>'}</a:tcPr></a:tc>`;
  };
  const rows = t.rows.map((r) => `<a:tr h="${Math.max(1, emu(r.h))}">${r.cells.map(cellXml).join('')}</a:tr>`).join('');
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${idn}" name="${esc(t.name ?? `Table ${idn}`)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${xfrm(t, 'p:xfrm')}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr/><a:tblGrid>${t.cols.map((w) => `<a:gridCol w="${Math.max(1, emu(w))}"/>`).join('')}</a:tblGrid>${rows}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
}

function notesXml(paras) {
  const body = paras.length ? paras.map((t) => `<a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${esc(t)}</a:t></a:r></a:p>`).join('') : '<a:p><a:endParaRPr lang="en-US" dirty="0"/></a:p>';
  return `${XML}<p:notes ${NS}><p:cSld><p:spTree>${GRP}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${body}</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Package
// ---------------------------------------------------------------------------------------------------------------

const rels = (list) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map((r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${esc(r.target)}"${r.external ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`;

export function buildPptx(deck) {
  const { w, h } = deck;
  const W = emu(w), H = emu(h);
  if (W > MAX_SLIDE_EMU || H > MAX_SLIDE_EMU || W < MIN_SLIDE_EMU || H < MIN_SLIDE_EMU) throw new Error(`slide size ${w}x${h} is outside the OOXML limit`);
  const parts = []; // { name, data }
  const types = { png: 'image/png', jpg: 'image/jpeg' };
  const used = new Set();
  const date = fixedDate().toISOString().replace(/\.\d+Z$/, 'Z');
  const n = deck.slides.length;
  const hasNotes = deck.slides.some((s) => (s.notes ?? []).length);
  const latinFont = deck.themeFont || 'Arial';

  parts.push({ name: 'ppt/slideMasters/slideMaster1.xml', data: masterXml() });
  parts.push({ name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: rels([{ id: 'rId1', type: `${REL}/slideLayout`, target: '../slideLayouts/slideLayout1.xml' }, { id: 'rId2', type: `${REL}/theme`, target: '../theme/theme1.xml' }]) });
  parts.push({ name: 'ppt/slideLayouts/slideLayout1.xml', data: layoutXml() });
  parts.push({ name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: rels([{ id: 'rId1', type: `${REL}/slideMaster`, target: '../slideMasters/slideMaster1.xml' }]) });
  parts.push({ name: 'ppt/theme/theme1.xml', data: themeXml('slides-commons', latinFont, latinFont) });
  if (hasNotes) {
    parts.push({ name: 'ppt/theme/theme2.xml', data: themeXml('slides-commons notes', latinFont, latinFont) });
    parts.push({ name: 'ppt/notesMasters/notesMaster1.xml', data: notesMasterXml(w, h) });
    parts.push({ name: 'ppt/notesMasters/_rels/notesMaster1.xml.rels', data: rels([{ id: 'rId1', type: `${REL}/theme`, target: '../theme/theme2.xml' }]) });
  }
  parts.push({ name: 'ppt/presProps.xml', data: `${XML}<p:presentationPr ${NS}/>` });
  parts.push({ name: 'ppt/viewProps.xml', data: `${XML}<p:viewPr ${NS}/>` });
  parts.push({ name: 'ppt/tableStyles.xml', data: `${XML}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>` });

  const imageFiles = new Map(); // image key -> media file name
  deck.slides.forEach((slide, i) => {
    const k = i + 1;
    const srels = [{ id: 'rId1', type: `${REL}/slideLayout`, target: '../slideLayouts/slideLayout1.xml' }];
    let next = 2;
    const links = new Map();
    const ctx = {
      image(key) {
        const img = deck.images.get(key);
        if (!img) throw new Error(`missing image ${key}`);
        if (!imageFiles.has(key)) { imageFiles.set(key, `image${imageFiles.size + 1}.${img.ext}`); used.add(img.ext); }
        const file = imageFiles.get(key);
        const ex = srels.find((r) => r.target === `../media/${file}`);
        if (ex) return ex.id;
        const id = `rId${next++}`;
        srels.push({ id, type: `${REL}/image`, target: `../media/${file}` });
        return id;
      },
      link(href) {
        if (!links.has(href)) { const id = `rId${next++}`; links.set(href, id); srels.push({ id, type: `${REL}/hyperlink`, target: href, external: true }); }
        return links.get(href);
      },
    };
    const xml = slideXml(slide, ctx);
    if ((slide.notes ?? []).length) {
      const id = `rId${next++}`;
      srels.push({ id, type: `${REL}/notesSlide`, target: `../notesSlides/notesSlide${k}.xml` });
      parts.push({ name: `ppt/notesSlides/notesSlide${k}.xml`, data: notesXml(slide.notes) });
      parts.push({ name: `ppt/notesSlides/_rels/notesSlide${k}.xml.rels`, data: rels([{ id: 'rId1', type: `${REL}/notesMaster`, target: '../notesMasters/notesMaster1.xml' }, { id: 'rId2', type: `${REL}/slide`, target: `../slides/slide${k}.xml` }]) });
    }
    parts.push({ name: `ppt/slides/slide${k}.xml`, data: xml });
    parts.push({ name: `ppt/slides/_rels/slide${k}.xml.rels`, data: rels(srels) });
  });
  for (const [key, file] of imageFiles) parts.push({ name: `ppt/media/${file}`, data: deck.images.get(key).data });

  const prels = [{ id: 'rId1', type: `${REL}/slideMaster`, target: 'slideMasters/slideMaster1.xml' }];
  deck.slides.forEach((_, i) => prels.push({ id: `rId${i + 2}`, type: `${REL}/slide`, target: `slides/slide${i + 1}.xml` }));
  let rn = n + 2;
  let notesRid = null;
  if (hasNotes) { notesRid = `rId${rn++}`; prels.push({ id: notesRid, type: `${REL}/notesMaster`, target: 'notesMasters/notesMaster1.xml' }); }
  prels.push({ id: `rId${rn++}`, type: `${REL}/theme`, target: 'theme/theme1.xml' });
  prels.push({ id: `rId${rn++}`, type: `${REL}/presProps`, target: 'presProps.xml' });
  prels.push({ id: `rId${rn++}`, type: `${REL}/viewProps`, target: 'viewProps.xml' });
  prels.push({ id: `rId${rn++}`, type: `${REL}/tableStyles`, target: 'tableStyles.xml' });
  parts.push({ name: 'ppt/_rels/presentation.xml.rels', data: rels(prels) });
  const pres = `${XML}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${hasNotes ? `<p:notesMasterIdLst><p:notesMasterId r:id="${notesRid}"/></p:notesMasterIdLst>` : ''}<p:sldIdLst>${deck.slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle>${lvl(1, 1800)}</p:defaultTextStyle></p:presentation>`;
  parts.push({ name: 'ppt/presentation.xml', data: pres });

  const title = deck.title || 'Presentation';
  parts.push({ name: 'docProps/core.xml', data: `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>slides-commons deck-export</dc:creator><cp:lastModifiedBy>slides-commons deck-export</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${date}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${date}</dcterms:modified></cp:coreProperties>` });
  parts.push({ name: 'docProps/app.xml', data: `${XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><TotalTime>0</TotalTime><Application>slides-commons deck-export</Application><PresentationFormat>Custom</PresentationFormat><Slides>${n}</Slides><Notes>${deck.slides.filter((s) => (s.notes ?? []).length).length}</Notes><HiddenSlides>0</HiddenSlides></Properties>` });
  parts.push({ name: '_rels/.rels', data: rels([{ id: 'rId1', type: `${REL}/officeDocument`, target: 'ppt/presentation.xml' }, { id: 'rId2', type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', target: 'docProps/core.xml' }, { id: 'rId3', type: `${REL}/extended-properties`, target: 'docProps/app.xml' }]) });

  const ov = (name, type) => `<Override PartName="/${name}" ContentType="${type}"/>`;
  const CT = 'application/vnd.openxmlformats-officedocument';
  let ct = `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`;
  for (const e of [...used].sort()) ct += `<Default Extension="${e}" ContentType="${types[e]}"/>`;
  ct += ov('ppt/presentation.xml', `${CT}.presentationml.presentation.main+xml`) + ov('ppt/slideMasters/slideMaster1.xml', `${CT}.presentationml.slideMaster+xml`) + ov('ppt/slideLayouts/slideLayout1.xml', `${CT}.presentationml.slideLayout+xml`) + ov('ppt/theme/theme1.xml', `${CT}.theme+xml`);
  if (hasNotes) ct += ov('ppt/theme/theme2.xml', `${CT}.theme+xml`) + ov('ppt/notesMasters/notesMaster1.xml', `${CT}.presentationml.notesMaster+xml`);
  deck.slides.forEach((s, i) => { ct += ov(`ppt/slides/slide${i + 1}.xml`, `${CT}.presentationml.slide+xml`); if ((s.notes ?? []).length) ct += ov(`ppt/notesSlides/notesSlide${i + 1}.xml`, `${CT}.presentationml.notesSlide+xml`); });
  ct += ov('ppt/presProps.xml', `${CT}.presentationml.presProps+xml`) + ov('ppt/viewProps.xml', `${CT}.presentationml.viewProps+xml`) + ov('ppt/tableStyles.xml', `${CT}.presentationml.tableStyles+xml`);
  ct += ov('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml') + ov('docProps/app.xml', `${CT}.extended-properties+xml`) + '</Types>';
  const entries = [{ name: '[Content_Types].xml', data: ct }, ...parts.sort((a, b) => (a.name < b.name ? -1 : 1))];
  return { buffer: makeZip(entries) };
}

// ---------------------------------------------------------------------------------------------------------------
// Self-check: reads the written file back (zip, content types, relationships, XML, ids, element order, images)
// ---------------------------------------------------------------------------------------------------------------

// Minimal strict XML well-formedness check + tokenizer. Returns { error, root } where nodes are { tag, attrs, children, text }.
export function parseXml(src) {
  let i = 0;
  const err = (m) => { throw new Error(`${m} at offset ${i}`); };
  const name = /[A-Za-z_][\w.:-]*/y;
  const stack = [];
  let root = null;
  const decode = (s) => s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e]));
  if (src.charCodeAt(0) === 0xfeff) i = 1;
  try {
    while (i < src.length) {
      if (src[i] !== '<') {
        const j = src.indexOf('<', i);
        const t = src.slice(i, j < 0 ? src.length : j);
        if (/&(?!(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);)/.test(t)) err('bad entity');
        if (/[\x00-\x08\x0B\x0C\x0E-\x1F￾￿]/.test(t)) err('invalid character');
        if (stack.length) stack[stack.length - 1].text += decode(t);
        else if (t.trim()) err('text outside the root element');
        i = j < 0 ? src.length : j;
        continue;
      }
      if (src.startsWith('<?', i)) { const j = src.indexOf('?>', i); if (j < 0) err('unterminated processing instruction'); i = j + 2; continue; }
      if (src.startsWith('<!--', i)) { const j = src.indexOf('-->', i); if (j < 0) err('unterminated comment'); i = j + 3; continue; }
      if (src.startsWith('</', i)) {
        i += 2; name.lastIndex = i; const m = name.exec(src); if (!m) err('bad end tag');
        i = name.lastIndex; while (/\s/.test(src[i])) i++;
        if (src[i] !== '>') err('bad end tag');
        i++;
        const top = stack.pop();
        if (!top || top.tag !== m[0]) err(`mismatched </${m[0]}>`);
        continue;
      }
      i++; name.lastIndex = i; const m = name.exec(src); if (!m) err('bad start tag');
      i = name.lastIndex;
      const node = { tag: m[0], attrs: {}, children: [], text: '' };
      for (;;) {
        const ws = i; while (/\s/.test(src[i] ?? '')) i++;
        if (src[i] === '>' || src.startsWith('/>', i)) break;
        if (i === ws) err('missing space between attributes');
        name.lastIndex = i; const a = name.exec(src); if (!a) err('bad attribute');
        i = name.lastIndex; while (/\s/.test(src[i])) i++;
        if (src[i] !== '=') err('attribute without value'); i++;
        while (/\s/.test(src[i])) i++;
        const q = src[i]; if (q !== '"' && q !== "'") err('unquoted attribute'); i++;
        const j = src.indexOf(q, i); if (j < 0) err('unterminated attribute');
        const v = src.slice(i, j);
        if (v.includes('<')) err('"<" in attribute');
        if (/&(?!(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);)/.test(v)) err('bad entity in attribute');
        if (a[0] in node.attrs) err(`duplicate attribute ${a[0]}`);
        node.attrs[a[0]] = decode(v); i = j + 1;
      }
      if (stack.length) stack[stack.length - 1].children.push(node); else if (root) err('more than one root element'); else root = node;
      if (src.startsWith('/>', i)) i += 2; else { i++; stack.push(node); }
    }
    if (stack.length) err(`unclosed <${stack[stack.length - 1].tag}>`);
    if (!root) err('no root element');
  } catch (e) { return { error: e.message }; }
  return { root };
}

// Child order required by the schema, for the elements this writer emits.
const ORDER = {
  'a:rPr': ['a:ln', 'a:noFill', 'a:solidFill', 'a:gradFill', 'a:effectLst', 'a:highlight', 'a:uLnTx', 'a:uLn', 'a:uFillTx', 'a:uFill', 'a:latin', 'a:ea', 'a:cs', 'a:sym', 'a:hlinkClick', 'a:hlinkMouseOver', 'a:rtl', 'a:extLst'],
  'a:pPr': ['a:lnSpc', 'a:spcBef', 'a:spcAft', 'a:buClrTx', 'a:buClr', 'a:buSzTx', 'a:buSzPct', 'a:buSzPts', 'a:buFontTx', 'a:buFont', 'a:buNone', 'a:buAutoNum', 'a:buChar', 'a:buBlip', 'a:tabLst', 'a:defRPr', 'a:extLst'],
  'p:spPr': ['a:xfrm', 'a:custGeom', 'a:prstGeom', 'a:noFill', 'a:solidFill', 'a:gradFill', 'a:blipFill', 'a:pattFill', 'a:grpFill', 'a:ln', 'a:effectLst', 'a:effectDag', 'a:scene3d', 'a:sp3d', 'a:extLst'],
  'a:tcPr': ['a:lnL', 'a:lnR', 'a:lnT', 'a:lnB', 'a:lnTlToBr', 'a:lnBlToTr', 'a:cell3D', 'a:noFill', 'a:solidFill', 'a:gradFill', 'a:blipFill', 'a:pattFill', 'a:grpFill', 'a:headers', 'a:extLst'],
  'a:ln': ['a:noFill', 'a:solidFill', 'a:gradFill', 'a:pattFill', 'a:prstDash', 'a:custDash', 'a:round', 'a:bevel', 'a:miter', 'a:headEnd', 'a:tailEnd', 'a:extLst'],
  'p:presentation': ['p:sldMasterIdLst', 'p:notesMasterIdLst', 'p:handoutMasterIdLst', 'p:sldIdLst', 'p:sldSz', 'p:notesSz', 'p:smartTags', 'p:embeddedFontLst', 'p:custShowLst', 'p:photoAlbum', 'p:custDataLst', 'p:kinsoku', 'p:defaultTextStyle', 'p:modifyVerifier', 'p:extLst'],
  'p:sp': ['p:nvSpPr', 'p:spPr', 'p:style', 'p:txBody', 'p:extLst'],
  'p:pic': ['p:nvPicPr', 'p:blipFill', 'p:spPr', 'p:style', 'p:extLst'],
  'p:sld': ['p:cSld', 'p:clrMapOvr', 'p:transition', 'p:timing', 'p:extLst'],
  'p:cSld': ['p:bg', 'p:spTree', 'p:custDataLst', 'p:controls', 'p:extLst'],
  'a:tc': ['a:txBody', 'a:tcPr', 'a:extLst'],
  'a:tbl': ['a:tblPr', 'a:tblGrid', 'a:tr'],
  'a:p': ['a:pPr', 'a:r', 'a:br', 'a:fld', 'a:endParaRPr'],
  'a:txBody': ['a:bodyPr', 'a:lstStyle', 'a:p'],
  'p:txBody': ['a:bodyPr', 'a:lstStyle', 'a:p'],
};
const WRAPPED = new Set(['a:p']); // children may repeat in any mix (r, br, fld) between pPr and endParaRPr

// Attribute value rules for what this writer emits (a mistake here makes PowerPoint show the repair dialog; the first one
// below was found by validating against the ISO 29500 transitional schemas: a:buSzPct wants a percentage string, not 100000).
const intIn = (lo, hi) => (v) => /^-?\d+$/.test(v) && Number(v) >= lo && Number(v) <= hi;
const ATTR_RULES = {
  'a:buSzPct': { val: (v) => /^\d+(\.\d+)?%$/.test(v) && parseFloat(v) >= 25 && parseFloat(v) <= 400 },
  'a:spcPts': { val: intIn(0, 158400) },
  'a:alpha': { val: intIn(0, 100000) },
  'a:srgbClr': { val: (v) => /^[0-9A-Fa-f]{6}$/.test(v) },
  'a:off': { x: intIn(-51206400, 51206400), y: intIn(-51206400, 51206400) },
  'a:ext': { cx: intIn(0, 51206400 * 2), cy: intIn(0, 51206400 * 2) },
  'a:gridCol': { w: intIn(0, 51206400) },
  'a:tr': { h: intIn(0, 51206400) },
  'a:ln': { w: intIn(0, 20116800) },
  'a:lnL': { w: intIn(0, 20116800) }, 'a:lnR': { w: intIn(0, 20116800) }, 'a:lnT': { w: intIn(0, 20116800) }, 'a:lnB': { w: intIn(0, 20116800) },
  'a:tc': { gridSpan: intIn(1, 1000), rowSpan: intIn(1, 1000), hMerge: (v) => /^(0|1|true|false)$/.test(v), vMerge: (v) => /^(0|1|true|false)$/.test(v) },
  'a:tcPr': { marL: intIn(0, 51206400), marR: intIn(0, 51206400), marT: intIn(0, 51206400), marB: intIn(0, 51206400), anchor: (v) => /^(t|ctr|b)$/.test(v) },
  'a:rPr': { spc: intIn(-400000, 400000), sz: intIn(100, 400000) },
  'a:pPr': { algn: (v) => /^(l|ctr|r|just|justLim|dist|thaiDist)$/.test(v), marL: intIn(0, 51206400), indent: intIn(-51206400, 51206400) },
  'a:bodyPr': { wrap: (v) => /^(none|square)$/.test(v), anchor: (v) => /^(t|ctr|b|just|dist)$/.test(v) },
  'a:buAutoNum': { startAt: intIn(1, 32767) },
  'a:prstDash': { val: (v) => /^(solid|dot|dash|lgDash|dashDot|lgDashDot|lgDashDotDot|sysDash|sysDot|sysDashDot|sysDashDotDot)$/.test(v) },
  'a:outerShdw': { blurRad: intIn(0, 51206400), dist: intIn(0, 51206400), dir: intIn(0, 21600000) },
  'p:sldId': { id: intIn(256, 2147483647) },
};
function walk(node, fn) { fn(node); for (const c of node.children) walk(c, fn); }

const dirOf = (p) => p.slice(0, p.lastIndexOf('/') + 1);
function resolveTarget(source, target) {
  const base = target.startsWith('/') ? [] : dirOf(source).split('/').filter(Boolean);
  for (const seg of (target.startsWith('/') ? target.slice(1) : target).split('/')) { if (seg === '..') base.pop(); else if (seg && seg !== '.') base.push(seg); }
  return base.join('/');
}

/** 'RRGGBB' when every pixel of an 8-bit RGB / RGBA PNG has the same colour, else null. */
export function pngSolidColor(data) {
  if (data.length < 33 || data.readUInt32BE(0) !== 0x89504e47 || data[24] !== 8 || data[28] !== 0) return null;
  const n = data[25] === 2 ? 3 : data[25] === 6 ? 4 : 0;
  if (!n) return null;
  const w = data.readUInt32BE(16), h = data.readUInt32BE(20), parts = [];
  for (let p = 8; p + 8 <= data.length;) {
    const len = data.readUInt32BE(p);
    if (data.toString('latin1', p + 4, p + 8) === 'IDAT') parts.push(data.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts)), stride = w * n;
  let prev = Buffer.alloc(stride);
  let first = null;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= n ? row[i - n] : 0, b = prev[i], c = i >= n ? prev[i - n] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      row[i] = (row[i] + add) & 255;
    }
    first ??= Buffer.from(row.subarray(0, n));
    for (let i = 0; i < stride; i++) if (row[i] !== first[i % n]) return null;
    prev = row;
  }
  return first ? first.toString('hex', 0, 3).toUpperCase() : null;
}

export function imageSize(data, ext) {
  if (ext === 'png' || (data[0] === 0x89 && data[1] === 0x50)) {
    if (data.length < 33 || data.readUInt32BE(0) !== 0x89504e47 || data.toString('latin1', 12, 16) !== 'IHDR') return null;
    return { w: data.readUInt32BE(16), h: data.readUInt32BE(20), type: 'png' };
  }
  if (data[0] === 0xff && data[1] === 0xd8) {
    let p = 2;
    while (p + 9 < data.length) {
      if (data[p] !== 0xff) { p++; continue; }
      const m = data[p + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7) || m === 0xff) { p += m === 0xff ? 1 : 2; continue; }
      const len = data.readUInt16BE(p + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: data.readUInt16BE(p + 5), w: data.readUInt16BE(p + 7), type: 'jpg' };
      p += 2 + len;
    }
  }
  return null;
}

export function checkPptx(buffer, expect = {}) {
  const errors = [], warnings = [];
  const { entries, problems } = readZip(buffer);
  for (const p of problems) errors.push(p);
  for (const [name, e] of entries) if (!e.crcOk) errors.push(`${name}: CRC mismatch`);
  const names = [...entries.keys()];
  if (names[0] !== '[Content_Types].xml') errors.push('[Content_Types].xml is not the first entry');
  const text = (n) => entries.get(n)?.data.toString('utf8');
  const stats = { parts: names.length, slides: 0, notes: 0, images: 0, shapes: 0, tables: 0, pictures: 0 };

  // XML well-formedness of every xml/rels part
  const docs = new Map();
  for (const n of names) {
    if (!/\.(xml|rels)$/.test(n)) continue;
    const r = parseXml(text(n));
    if (r.error) errors.push(`${n}: XML not well-formed: ${r.error}`); else docs.set(n, r.root);
  }
  // Content types
  const ct = docs.get('[Content_Types].xml');
  const defaults = new Map(), overrides = new Map();
  if (!ct) errors.push('[Content_Types].xml missing or unreadable');
  else for (const c of ct.children) {
    if (c.tag === 'Default') defaults.set(c.attrs.Extension?.toLowerCase(), c.attrs.ContentType);
    else if (c.tag === 'Override') overrides.set(c.attrs.PartName, c.attrs.ContentType);
  }
  for (const [pn] of overrides) if (!entries.has(pn.slice(1))) errors.push(`content type override for a missing part ${pn}`);
  for (const n of names) {
    if (n === '[Content_Types].xml') continue;
    const ext = n.includes('.') ? n.slice(n.lastIndexOf('.') + 1).toLowerCase() : '';
    if (!overrides.has('/' + n) && !defaults.has(ext)) errors.push(`${n}: no content type`);
  }
  // Relationships
  const relsOf = new Map();
  for (const [n, root] of docs) {
    if (!n.endsWith('.rels')) continue;
    const src = n.replace(/_rels\/([^/]+)\.rels$/, '$1');
    if (src !== '' && !n.startsWith('_rels/') && !entries.has(src)) errors.push(`${n}: relationships for a missing part ${src}`);
    const ids = new Set(), map = new Map();
    for (const r of root.children) {
      if (ids.has(r.attrs.Id)) errors.push(`${n}: duplicate relationship id ${r.attrs.Id}`);
      ids.add(r.attrs.Id);
      if (!r.attrs.Type || !r.attrs.Target) errors.push(`${n}: relationship ${r.attrs.Id} lacks Type or Target`);
      if (r.attrs.TargetMode === 'External') { if (!/^(https?:|mailto:)/i.test(r.attrs.Target)) errors.push(`${n}: unsafe external target ${r.attrs.Target}`); map.set(r.attrs.Id, { external: true, target: r.attrs.Target, type: r.attrs.Type }); continue; }
      const t = resolveTarget(n.startsWith('_rels/') ? '' : src, r.attrs.Target);
      if (!entries.has(t)) errors.push(`${n}: relationship ${r.attrs.Id} points to a missing part ${t}`);
      map.set(r.attrs.Id, { target: t, type: r.attrs.Type });
    }
    relsOf.set(n.startsWith('_rels/') ? '' : src, map);
  }
  const root = relsOf.get('');
  const mainRel = root && [...root.values()].find((r) => r.type.endsWith('/officeDocument'));
  if (!mainRel) errors.push('no officeDocument relationship');
  // Element order and per-part checks
  for (const [n, doc] of docs) {
    if (!n.startsWith('ppt/') || n.endsWith('.rels')) continue;
    walk(doc, (node) => {
      const rules = ATTR_RULES[node.tag];
      if (rules) for (const [k, ok] of Object.entries(rules)) if (node.attrs[k] !== undefined && !ok(node.attrs[k])) errors.push(`${n}: <${node.tag} ${k}="${node.attrs[k]}"> is not a valid value`);
      const order = ORDER[node.tag];
      if (!order) return;
      let last = -1;
      for (const c of node.children) {
        const k = order.indexOf(c.tag);
        if (k < 0) { if (!WRAPPED.has(node.tag)) errors.push(`${n}: <${c.tag}> is not allowed in <${node.tag}>`); continue; }
        if (WRAPPED.has(node.tag)) { if (c.tag === 'a:pPr' && last > -1) errors.push(`${n}: <a:pPr> must come first in <a:p>`); if (c.tag === 'a:endParaRPr') last = 99; else if (last === 99) errors.push(`${n}: <a:endParaRPr> must be last in <a:p>`); continue; }
        if (k < last) errors.push(`${n}: <${c.tag}> is out of order inside <${node.tag}>`);
        last = Math.max(last, k);
      }
      if (node.tag === 'a:rPr' || node.tag === 'a:endParaRPr') {
        const sz = node.attrs.sz; if (sz !== undefined && !(Number(sz) >= 100 && Number(sz) <= 400000)) errors.push(`${n}: font size ${sz} out of range`);
      }
    });
  }
  // Presentation
  const pres = mainRel && docs.get(mainRel.target);
  const slideTargets = [];
  if (pres) {
    const prel = relsOf.get(mainRel.target) ?? new Map();
    const sz = pres.children.find((c) => c.tag === 'p:sldSz');
    if (!sz) errors.push('p:sldSz missing');
    else {
      const cx = Number(sz.attrs.cx), cy = Number(sz.attrs.cy);
      if (!(cx >= MIN_SLIDE_EMU && cx <= MAX_SLIDE_EMU && cy >= MIN_SLIDE_EMU && cy <= MAX_SLIDE_EMU)) errors.push(`slide size ${cx}x${cy} EMU outside the allowed range`);
      stats.size = { cx, cy };
    }
    const mids = pres.children.find((c) => c.tag === 'p:sldMasterIdLst')?.children ?? [];
    if (mids.length !== 1) errors.push(`expected exactly 1 slide master, found ${mids.length}`);
    const seen = new Set();
    for (const s of pres.children.find((c) => c.tag === 'p:sldIdLst')?.children ?? []) {
      const id = Number(s.attrs.id);
      if (!(id >= 256 && id < 2147483648)) errors.push(`slide id ${id} out of range`);
      if (seen.has(id)) errors.push(`duplicate slide id ${id}`);
      seen.add(id);
      const rel = prel.get(s.attrs['r:id']);
      if (!rel) errors.push(`slide ${id}: r:id ${s.attrs['r:id']} not in presentation rels`); else slideTargets.push(rel.target);
    }
    const nm = pres.children.find((c) => c.tag === 'p:notesMasterIdLst');
    if (nm && !nm.children.every((c) => prel.get(c.attrs['r:id'])?.type.endsWith('/notesMaster'))) errors.push('notesMasterId does not point at a notesMaster');
  }
  stats.slides = slideTargets.length;
  if (expect.slides !== undefined && slideTargets.length !== expect.slides) errors.push(`slide count ${slideTargets.length}, expected ${expect.slides}`);
  if (expect.w && stats.size && (stats.size.cx !== emu(expect.w) || stats.size.cy !== emu(expect.h))) errors.push('slide size differs from the deck size');

  const slideText = [], notesText = [], altText = [];
  const paraText = (p) => { let s = ''; walk(p, (n) => { if (n.tag === 'a:t') s += n.text; }); return s; };
  const textOf = (doc) => { const out = []; walk(doc, (n) => { if (n.tag === 'a:p') out.push(paraText(n)); }); return out; };
  const usedImages = new Set();
  for (const sp of slideTargets) {
    const doc = docs.get(sp);
    if (!doc) { slideText.push([]); altText.push([]); notesText.push([]); continue; }
    const rel = relsOf.get(sp) ?? new Map();
    const ids = new Set();
    let sh = 0;
    const alts = [];
    const slideNs = ['xmlns:a', 'xmlns:r', 'xmlns:p'].every((k) => doc.attrs[k]);
    if (!slideNs) errors.push(`${sp}: missing namespace declarations`);
    walk(doc, (n) => {
      if (n.tag === 'p:cNvPr' && n.attrs.descr) alts.push(n.attrs.descr);
      if (['p:cNvPr'].includes(n.tag)) {
        if (ids.has(n.attrs.id)) errors.push(`${sp}: duplicate shape id ${n.attrs.id}`);
        if (!/^\d+$/.test(n.attrs.id ?? '')) errors.push(`${sp}: shape without a numeric id`);
        ids.add(n.attrs.id);
      }
      if (n.tag === 'p:sp' || n.tag === 'p:cxnSp') { sh++; stats.shapes++; }
      if (n.tag === 'p:pic') stats.pictures++;
      if (n.tag === 'a:tbl') {
        stats.tables++;
        const cols = n.children.find((c) => c.tag === 'a:tblGrid')?.children.length ?? 0;
        const rows = n.children.filter((c) => c.tag === 'a:tr');
        rows.forEach((r, ri) => { const cells = r.children.filter((c) => c.tag === 'a:tc'); if (cells.length !== cols) errors.push(`${sp}: table row ${ri + 1} has ${cells.length} cells for ${cols} columns`); });
        for (const r of rows) for (const c of r.children) if (c.tag === 'a:tc' && !c.children.some((x) => x.tag === 'a:txBody')) errors.push(`${sp}: table cell without txBody`);
      }
      for (const [k, v] of Object.entries(n.attrs)) {
        if (!/^r:(id|embed|link)$/.test(k)) continue;
        const r = rel.get(v);
        if (!r) errors.push(`${sp}: ${k}="${v}" has no relationship`);
        else if (k === 'r:embed') usedImages.add(r.target);
      }
      if (n.tag === 'a:t' && /[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(n.text)) errors.push(`${sp}: control character in text`);
      if (n.tag === 'a:ext' && n.attrs.cx !== undefined && !(Number(n.attrs.cx) >= 0 && Number(n.attrs.cy) >= 0)) errors.push(`${sp}: negative extent`);
    });
    slideText.push(textOf(doc));
    altText.push(alts);
    const nrel = [...rel.values()].find((r) => r.type.endsWith('/notesSlide'));
    if (nrel) {
      stats.notes++;
      const nd = docs.get(nrel.target);
      const body = [];
      if (nd) walk(nd, (n) => { if (n.tag === 'p:sp') { const ph = []; walk(n, (x) => { if (x.tag === 'p:ph') ph.push(x.attrs.type); }); if (ph[0] === 'body') body.push(...textOf(n)); } });
      notesText.push(body);
      const back = relsOf.get(nrel.target) ?? new Map();
      if (![...back.values()].some((r) => r.type.endsWith('/notesMaster'))) errors.push(`${nrel.target}: no notesMaster relationship`);
      if (![...back.values()].some((r) => r.type.endsWith('/slide') && r.target === sp)) errors.push(`${nrel.target}: does not point back at its slide`);
    } else notesText.push([]);
  }
  // Images: present and decodable
  for (const n of names) {
    if (!n.startsWith('ppt/media/')) continue;
    stats.images++;
    const sz = imageSize(entries.get(n).data, n.split('.').pop());
    if (!sz || !(sz.w > 0 && sz.h > 0)) errors.push(`${n}: not a decodable PNG/JPEG header`);
    else if (!usedImages.has(n)) warnings.push(`${n}: not used by any slide`);
  }
  if (mainRel) {
    const mrel = relsOf.get(mainRel.target) ?? new Map();
    const masters = [...mrel.values()].filter((r) => r.type.endsWith('/slideMaster'));
    if (masters.length !== 1) errors.push(`expected 1 slide master relationship, found ${masters.length}`);
    for (const m of masters) {
      const mm = relsOf.get(m.target) ?? new Map();
      if (![...mm.values()].some((r) => r.type.endsWith('/theme'))) errors.push(`${m.target}: no theme`);
      if (![...mm.values()].some((r) => r.type.endsWith('/slideLayout'))) errors.push(`${m.target}: no layout`);
    }
  }
  return { errors, warnings, slides: slideText, alt: altText, notes: notesText, stats };
}
