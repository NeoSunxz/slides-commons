// Dependency-free PNG downscaler (box filter) for gallery thumbnails.
//
// Supports 8-bit RGB / RGBA / palette, non-interlaced PNG (which is what the screenshots
// are). Anything else returns null and the caller falls back to the original file.

import zlib from 'node:zlib';

const crc32 = zlib.crc32 ?? (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
})();

const HEAVY_BYTES = 90 * 1024; // thumbnails above this (photos, chalk, crayon) are stored with a 256-colour palette

const DIFFUSION = 0.6; // share of the rounding error passed on: enough against banding, still compresses well

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

function decode(buf) {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(SIGNATURE)) return null;
  let pos = 8, hdr = null, plte = null, trns = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') hdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    else if (type === 'PLTE') plte = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!hdr || hdr.depth !== 8 || hdr.interlace !== 0 || ![2, 3, 6].includes(hdr.color) || (hdr.color === 3 && !plte)) return null;
  const bpp = { 2: 3, 3: 1, 6: 4 }[hdr.color];
  const stride = hdr.w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  if (raw.length < (stride + 1) * hdr.h) return null;
  const px = Buffer.alloc(stride * hdr.h);
  for (let y = 0; y < hdr.h; y++) {
    const f = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    const up = dst - stride;
    if (f === 0) raw.copy(px, dst, src, src + stride);
    else if (f === 1) {
      for (let x = 0; x < stride; x++) px[dst + x] = raw[src + x] + (x >= bpp ? px[dst + x - bpp] : 0);
    } else if (f === 2) {
      for (let x = 0; x < stride; x++) px[dst + x] = raw[src + x] + (y > 0 ? px[up + x] : 0);
    } else if (f === 3) {
      for (let x = 0; x < stride; x++) px[dst + x] = raw[src + x] + (((x >= bpp ? px[dst + x - bpp] : 0) + (y > 0 ? px[up + x] : 0)) >> 1);
    } else if (f === 4) {
      for (let x = 0; x < stride; x++) {
        const a = x >= bpp ? px[dst + x - bpp] : 0;
        const b = y > 0 ? px[up + x] : 0;
        const c = x >= bpp && y > 0 ? px[up + x - bpp] : 0;
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        px[dst + x] = raw[src + x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
    } else return null;
  }
  if (hdr.color !== 3) return { ...hdr, bpp, px };
  // Palette image: look the colours up, so that averaging works on colours and not on indexes.
  const n = trns ? 4 : 3;
  const out = Buffer.alloc(hdr.w * hdr.h * n);
  for (let i = 0; i < px.length; i++) {
    plte.copy(out, i * n, px[i] * 3, px[i] * 3 + 3);
    if (trns) out[i * n + 3] = px[i] < trns.length ? trns[px[i]] : 255;
  }
  return { ...hdr, bpp: n, px: out };
}

function resize(img, tw, th) {
  const { w, h, bpp, px } = img;
  const out = Buffer.alloc(tw * th * bpp);
  const acc = new Uint32Array(tw * bpp);
  const xs = new Uint32Array(tw + 1);
  for (let ox = 0; ox <= tw; ox++) xs[ox] = Math.floor((ox * w) / tw);
  for (let oy = 0; oy < th; oy++) {
    const y0 = Math.floor((oy * h) / th);
    const y1 = Math.max(y0 + 1, Math.floor(((oy + 1) * h) / th));
    acc.fill(0);
    for (let y = y0; y < y1; y++) {
      const row = y * w * bpp;
      for (let ox = 0; ox < tw; ox++) {
        const x0 = xs[ox], x1 = Math.max(x0 + 1, xs[ox + 1]);
        for (let x = x0; x < x1; x++) {
          const i = row + x * bpp;
          const o = ox * bpp;
          acc[o] += px[i]; acc[o + 1] += px[i + 1]; acc[o + 2] += px[i + 2];
          if (bpp === 4) acc[o + 3] += px[i + 3];
        }
      }
    }
    for (let ox = 0; ox < tw; ox++) {
      const n = (y1 - y0) * (Math.max(xs[ox] + 1, xs[ox + 1]) - xs[ox]);
      for (let c = 0; c < bpp; c++) out[(oy * tw + ox) * bpp + c] = Math.round(acc[ox * bpp + c] / n);
    }
  }
  return out;
}

// 256 colours picked by median cut over a 15-bit histogram, then a light error diffusion so that
// soft gradients (fog, studio walls) do not band. RGB only. Returns { index, palette }.
function quantize(px, w, h) {
  const sums = new Float64Array(32768 * 4); // r, g, b, count
  for (let i = 0; i < px.length; i += 3) {
    const k = ((px[i] >> 3 << 10) | (px[i + 1] >> 3 << 5) | px[i + 2] >> 3) * 4;
    sums[k] += px[i]; sums[k + 1] += px[i + 1]; sums[k + 2] += px[i + 2]; sums[k + 3]++;
  }
  const colours = [];
  for (let k = 0; k < sums.length; k += 4) {
    const n = sums[k + 3];
    if (n) colours.push([sums[k] / n, sums[k + 1] / n, sums[k + 2] / n, n]);
  }
  const box = (list) => {
    let best = 0, axis = 0, mean = [0, 0, 0], total = 0;
    for (const c of list) { total += c[3]; for (let a = 0; a < 3; a++) mean[a] += c[a] * c[3]; }
    mean = mean.map((m) => m / total);
    for (let a = 0; a < 3; a++) {
      let spread = 0;
      for (const c of list) spread += (c[a] - mean[a]) ** 2 * c[3];
      if (spread > best) { best = spread; axis = a; }
    }
    return { list, best, axis, mean };
  };
  const boxes = [box(colours)];
  while (boxes.length < 256) {
    let k = 0;
    for (let i = 1; i < boxes.length; i++) if (boxes[i].best > boxes[k].best) k = i;
    const { list, best, axis, mean } = boxes[k];
    if (!best) break;
    const low = list.filter((c) => c[axis] <= mean[axis]);
    const high = list.filter((c) => c[axis] > mean[axis]);
    if (!low.length || !high.length) { boxes[k].best = 0; continue; }
    boxes.splice(k, 1, box(low), box(high));
  }
  // Sorted by brightness: neighbouring pixels then have close indexes, which compresses better.
  const pal = boxes.map((b) => b.mean.map(Math.round)).sort((a, b) => (a[0] * 3 + a[1] * 6 + a[2]) - (b[0] * 3 + b[1] * 6 + b[2]));
  const cache = new Int16Array(32768 * 8).fill(-1); // 6 bits per channel
  const nearest = (r, g, b) => {
    const key = (r >> 2 << 12) | (g >> 2 << 6) | b >> 2;
    if (cache[key] >= 0) return cache[key];
    let k = 0, d = Infinity;
    for (let i = 0; i < pal.length; i++) {
      const e = (pal[i][0] - r) ** 2 * 3 + (pal[i][1] - g) ** 2 * 6 + (pal[i][2] - b) ** 2;
      if (e < d) { d = e; k = i; }
    }
    return (cache[key] = k);
  };
  const index = Buffer.alloc(w * h);
  let row = new Float32Array((w + 2) * 3), next = new Float32Array((w + 2) * 3);
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3, e = (x + 1) * 3;
      const v = [0, 1, 2].map((c) => clamp(px[i + c] + row[e + c]));
      const k = nearest(v[0], v[1], v[2]);
      index[y * w + x] = k;
      for (let c = 0; c < 3; c++) {
        const err = (v[c] - pal[k][c]) * DIFFUSION / 16;
        row[e + 3 + c] += err * 7; next[e - 3 + c] += err * 3; next[e + c] += err * 5; next[e + 3 + c] += err;
      }
    }
    [row, next] = [next, row];
    next.fill(0);
  }
  return { index, palette: Buffer.from(pal.flat()) };
}

function encode(px, w, h, bpp, palette = null) {
  const stride = w * bpp;
  const out = Buffer.alloc((stride + 1) * h);
  const tmp = [0, 1, 2, 3].map(() => Buffer.alloc(stride));
  const FILTERS = [0, 1, 2, 4];
  for (let y = 0; y < h; y++) {
    const cur = y * stride, up = cur - stride;
    const score = [0, 0, 0, 0];
    for (let x = 0; x < stride; x++) {
      const v = px[cur + x];
      const a = x >= bpp ? px[cur + x - bpp] : 0;
      const b = y > 0 ? px[up + x] : 0;
      const c = x >= bpp && y > 0 ? px[up + x - bpp] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const r0 = v, r1 = (v - a) & 255, r2 = (v - b) & 255, r4 = (v - paeth) & 255;
      tmp[0][x] = r0; tmp[1][x] = r1; tmp[2][x] = r2; tmp[3][x] = r4;
      score[0] += r0 < 128 ? r0 : 256 - r0;
      score[1] += r1 < 128 ? r1 : 256 - r1;
      score[2] += r2 < 128 ? r2 : 256 - r2;
      score[3] += r4 < 128 ? r4 : 256 - r4;
    }
    let k = 0;
    for (let i = 1; i < 4; i++) if (score[i] < score[k]) k = i;
    out[y * (stride + 1)] = FILTERS[k];
    tmp[k].copy(out, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = palette ? 3 : bpp === 4 ? 6 : 2;
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), ...(palette ? [chunk('PLTE', palette)] : []), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Downscale a PNG to at most `maxWidth` wide. Returns { data, width, height } or null. */
export function thumbnail(buf, maxWidth = 640) {
  let img;
  try { img = decode(buf); } catch { return null; }
  if (!img) return null;
  const tw = Math.min(img.w, maxWidth);
  const th = Math.max(1, Math.round((img.h * tw) / img.w));
  if (tw === img.w) return null; // already small enough: use the original
  const px = resize(img, tw, th);
  let data = encode(px, tw, th, img.bpp);
  if (data.length > HEAVY_BYTES && img.bpp === 3) {
    const { index, palette } = quantize(px, tw, th);
    const small = encode(index, tw, th, 1, palette);
    if (small.length < data.length) data = small;
  }
  return { data, width: tw, height: th };
}
