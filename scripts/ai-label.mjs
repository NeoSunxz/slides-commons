// Writes the "made by an AI model" label into the metadata of a template's AI-generated pictures.
//
//   node scripts/ai-label.mjs <slug> [<slug> …]     every picture that template.json marks "ai": true
//
// Image tools drop metadata when they resize a picture, including the provenance data (C2PA) the
// model provider put there. Provider terms and labelling rules ask for the label to stay with the file, so it is
// written back as XMP: the IPTC digital source type "trainedAlgorithmicMedia", the tool, and a
// plain sentence. The pixels are not touched. scripts/collection-checks.mjs requires the label.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_TYPE = 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia';
const XMP_ID = 'http://ns.adobe.com/xap/1.0/\0';

export const hasAiLabel = (buf) => buf.includes(SOURCE_TYPE);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const packet = (tool) => `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" xmp:CreatorTool="${esc(tool)}" Iptc4xmpExt:DigitalSourceType="${SOURCE_TYPE}"><dc:description><rdf:Alt><rdf:li xml:lang="x-default">AI-generated picture. AI 生成的图片。</rdf:li></rdf:Alt></dc:description></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="r"?>`;

// JPEG or WebP in, the same format out.
export function addAiLabel(image, tool) {
  if (hasAiLabel(image)) return image;
  if (image.length > 12 && image.readUInt16BE(0) === 0xffd8) return labelJpeg(image, packet(tool));
  if (image.subarray(0, 4).toString('latin1') === 'RIFF' && image.subarray(8, 12).toString('latin1') === 'WEBP') return labelWebp(image, packet(tool));
  throw new Error('not a JPEG or WebP file');
}

// One "XMP " chunk at the end. Only the extended format (VP8X, always used for pictures with
// transparency) can hold metadata; its flags and the RIFF size are updated.
function labelWebp(webp, xmp) {
  if (webp.subarray(12, 16).toString('latin1') !== 'VP8X') throw new Error('a WebP file without transparency cannot hold the label as it is; save it as JPEG');
  if (webp[20] & 0x04) throw new Error('the file already has XMP metadata without the AI label');
  const body = Buffer.from(xmp, 'utf8');
  const head = Buffer.alloc(8);
  head.write('XMP ', 0, 'latin1');
  head.writeUInt32LE(body.length, 4);
  const out = Buffer.concat([webp, head, body, Buffer.alloc(body.length % 2)]);
  out[20] |= 0x04;
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

// One XMP segment after SOI (and JFIF, which must stay first).
function labelJpeg(jpeg, xmp) {
  let at = 2;
  if (jpeg.readUInt16BE(at) === 0xffe0) at += 2 + jpeg.readUInt16BE(at + 2);
  for (let p = at; jpeg[p] === 0xff && jpeg[p + 1] !== 0xda; p += 2 + jpeg.readUInt16BE(p + 2)) {
    if (jpeg[p + 1] === 0xe1 && jpeg.subarray(p + 4, p + 4 + XMP_ID.length).toString('latin1') === XMP_ID) throw new Error('the file already has XMP metadata without the AI label');
  }
  const body = Buffer.concat([Buffer.from(XMP_ID, 'latin1'), Buffer.from(xmp, 'utf8')]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, at), head, body, jpeg.subarray(at)]);
}

function main(slugs) {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'collections');
  if (!slugs.length) { console.error('usage: node scripts/ai-label.mjs <slug> [<slug> …]'); return 2; }
  for (const slug of slugs) {
    const dir = fs.readdirSync(root).map((c) => path.join(root, c, 'templates', slug)).find((d) => fs.existsSync(path.join(d, 'template.json')));
    if (!dir) { console.error(`no collection template "${slug}"`); return 1; }
    let n = 0;
    for (const p of JSON.parse(fs.readFileSync(path.join(dir, 'template.json'), 'utf8')).photos ?? []) {
      if (p.ai !== true) continue;
      const file = path.join(dir, ...p.file.split('/'));
      const before = fs.readFileSync(file);
      const after = addAiLabel(before, p.note?.match(/Seedream [\d.]+/)?.[0] ?? 'AI image model');
      if (after !== before) { fs.writeFileSync(file, after); n++; }
    }
    console.log(`${slug}: ${n} picture(s) labelled`);
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
