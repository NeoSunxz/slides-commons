// Stricter checks for templates that live inside this repository (sources with
// `collection: true`). Pure functions: they take the template record and file paths and
// return a list of problem strings, each naming the file and how to fix it.
// Used by scripts/build.mjs (and therefore by `npm run validate`).

import fs from 'node:fs';
import path from 'node:path';
import { hasAiLabel } from './ai-label.mjs';

// The one place that lists the licenses a contributed template may use.
// Each entry: SPDX id -> regexes that all must match the LICENSE file text (loose check).
export const ALLOWED_LICENSES = {
  'MIT': [/MIT License|Permission is hereby granted, free of charge/i, /Copyright/i],
  'Apache-2.0': [/Apache License/i, /Version 2\.0/i],
  'CC-BY-4.0': [/Creative Commons/i, /Attribution 4\.0/i],
  'CC0-1.0': [/CC0|Public Domain Dedication/i],
};

// Licenses a declared photo may carry. "MIT" means made for this template (by its author).
export const PHOTO_LICENSES = ['CC0-1.0', 'Public Domain', 'MIT'];
export const PHOTO_EXT = /\.(?:jpe?g|png|webp)$/i;

export const LIMITS = {
  htmlBytes: 1.5 * 1024 * 1024,        // template.html
  rasterDataUriBytes: 200 * 1024,      // all raster data: URIs together (abstract shapes only)
  photoBytes: 450 * 1024,              // each declared photo
  photosTotalBytes: 3 * 1024 * 1024,   // all declared photos together
  screenshotBytes: 1.5 * 1024 * 1024,  // each screenshot
  screenshotCount: 3,
  screenshotSize: { width: 1920, height: 1080 },
};

export const TODO_RE = /\bTODO\b/;
const RASTER_EXT = 'png|jpe?g|gif|webp|avif|bmp|tiff?|ico';

const kb = (n) => `${Math.round(n / 1024)} KB`;

// A heading line (any level) matching `re`.
const hasHeading = (md, re) => md.split(/\r?\n/).some((l) => /^#{1,6}\s/.test(l) && re.test(l));

// Raster files the html points at (src, srcset, url()), as paths relative to the template folder.
function rasterRefs(bare) {
  const refs = new Set();
  const add = (raw) => {
    let v = raw.trim();
    if (!v || /^(?:data:|#)/i.test(v)) return;
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(v)) { if (new RegExp(`\\.(?:${RASTER_EXT})(?:[?#]|$)`, 'i').test(v)) refs.add(v); return; }
    v = v.replace(/[?#].*$/, '');
    try { v = decodeURI(v); } catch { /* keep as written */ }
    v = path.posix.normalize(v.replace(/\\/g, '/'));
    if (new RegExp(`\\.(?:${RASTER_EXT})$`, 'i').test(v)) refs.add(v);
  };
  for (const m of bare.matchAll(/url\(\s*(["']?)([^"')]*)\1\s*\)/gi)) add(m[2]);
  for (const m of bare.matchAll(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) add(m[1] ?? m[2] ?? m[3]);
  for (const m of bare.matchAll(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) for (const part of (m[1] ?? m[2]).split(',')) add(part.trim().split(/\s+/)[0] ?? '');
  return refs;
}

// Templates that declare "photos" in template.json: real photographs are allowed, but only as
// separate files under photos/, each declared with its credit and an open license.
function checkPhotos(ctx, photos, bare, at) {
  const { rel } = ctx;
  const out = [];
  const meta = rel(ctx.metaPath);
  const dir = path.dirname(ctx.htmlPath);
  const declared = new Map();
  let total = 0;
  photos.forEach((p, i) => {
    const who = `${meta}: photos[${i}]${p.file ? ` (${p.file})` : ''}`;
    if (!PHOTO_EXT.test(p.file) || !/^photos\/[^/]+$/.test(p.file)) out.push(`${at} ${who} must be a .jpg, .jpeg, .png or .webp file directly in photos/. Fix: move or convert it.`);
    if (declared.has(p.file)) { out.push(`${at} ${who} is declared twice. Fix: remove the duplicate entry.`); return; }
    declared.set(p.file, p);
    if (!PHOTO_LICENSES.includes(p.license)) out.push(`${at} ${who}: license "${p.license}" is not allowed for photos. Fix: use a photo that is ${PHOTO_LICENSES.join(', ')} (no CC-BY, no stock-site licenses), or leave it out.`);
    if (p.license !== 'MIT' && !/^https?:\/\//.test(p.source ?? '')) out.push(`${at} ${who}: "source" (URL of the page the photo came from) is required unless license is "MIT" (made for this template). Fix: add "source": "https://…".`);
    if (/\b(?:unknown|anonymous|n\/a|various)\b/i.test(p.author ?? '')) out.push(`${at} ${who}: author "${p.author}" does not name a photographer, so the license cannot be verified. Fix: name the photographer, or use another photo.`);
    if (p.license !== 'MIT' && !p.note?.trim()) out.push(`${at} ${who}: "note" must say how the license was verified (see the photo rule in CONTRIBUTING.md). Fix: add e.g. "note": "CC0: released by the photographer on Wikimedia Commons."`);
    if (p.ai === true && !p.note?.trim()) out.push(`${at} ${who}: "ai": true requires "note" naming the AI model or tool that made the picture and confirming its terms allow redistribution. Fix: add e.g. "note": "AI-generated with <tool/model>; its terms allow redistribution."`);
    if (p.ai !== true && /\bAI[- ]generated\b/i.test(p.note ?? '')) out.push(`${at} ${who}: "note" says the picture is AI-generated but "ai" is not true. Fix: set "ai": true so the site and the pack disclose it.`);
    const abs = path.join(dir, ...p.file.split('/'));
    if (!fs.existsSync(abs)) { out.push(`${at} ${who} does not exist (${rel(abs)}). Fix: add the file or remove the entry.`); return; }
    if (p.ai === true && !hasAiLabel(fs.readFileSync(abs))) out.push(`${at} ${who} is AI-generated but the file's metadata does not say so (image tools drop it when they resize). Fix: run "node scripts/ai-label.mjs ${path.basename(dir)}".`);
    const bytes = fs.statSync(abs).size;
    total += bytes;
    if (bytes > LIMITS.photoBytes) out.push(`${at} ${rel(abs)} is ${kb(bytes)}; the limit is ${kb(LIMITS.photoBytes)} per photo. Fix: downscale it (about 1600 px wide is plenty) or lower the JPEG quality.`);
  });
  if (total > LIMITS.photosTotalBytes) out.push(`${at} the photos total ${kb(total)}; the limit is ${kb(LIMITS.photosTotalBytes)} together. Fix: use fewer or smaller photos.`);

  const refs = rasterRefs(bare);
  for (const r of refs) {
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(r)) out.push(`${at} ${rel(ctx.htmlPath)} references a remote raster image (${r}). Fix: photos are shipped as files under photos/ and declared in template.json; never hotlink.`);
    else if (!declared.has(r)) out.push(`${at} ${rel(ctx.htmlPath)} references raster image ${r}, which is not declared in "photos" of ${meta}. Fix: declare it (file, title, author, license, source) or remove the reference.`);
  }
  for (const f of declared.keys()) {
    if (!refs.has(f)) out.push(`${at} photo ${f} is declared in ${meta} but template.html does not use it. Fix: use it (<img src="${f}"> or url(${f})) or remove the file and its entry.`);
  }
  for (const a of ctx.assets) {
    if (new RegExp(`\\.(?:${RASTER_EXT})$`, 'i').test(a) && !declared.has(a)) out.push(`${at} asset ${a} is a raster image that is not declared in "photos" of ${meta}. Fix: declare it (only photos/*.jpg|png|webp are allowed) or remove it.`);
  }
  for (const m of bare.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=/i.test(m[0])) out.push(`${at} ${rel(ctx.htmlPath)} has an <img> without an alt attribute (${m[0].slice(0, 60)}…). Fix: add alt="…" describing the photo (alt="" if purely decorative).`);
  }
  let rasterData = 0;
  for (const m of bare.matchAll(/data:image\/(?:png|jpe?g|gif|webp|avif|bmp)[^"')\s]*/gi)) rasterData += m[0].length;
  if (rasterData > LIMITS.rasterDataUriBytes) out.push(`${at} ${rel(ctx.htmlPath)} embeds ${kb(rasterData)} of raster data: URIs; the limit is ${kb(LIMITS.rasterDataUriBytes)} in total. Fix: ship photos as files under photos/ instead.`);
  return out;
}

// Private (internal) sources: ctx.private. The quality rules stay (design.md sections, html size, screenshots,
// no TODO); the open-source rules are relaxed: license list, author URL, LICENSE text and the
// no-raster-images rule (a company template may carry its logo).
// `ctx`: { t, rel, html, htmlFile, designMd, designPath, designFile, screenshots, assets,
//          perTemplateLicense, licensePath, metaPath, metaExplicit }
export function checkCollectionTemplate(ctx) {
  const { t, rel } = ctx;
  const at = `${t.slug}:`;
  const out = [];

  // --- metadata: credit and license ------------------------------------------------------
  if (!ctx.private && !Object.hasOwn(ALLOWED_LICENSES, t.license)) {
    out.push(`${at} ${rel(ctx.metaPath)}: license "${t.license}" is not allowed for collection templates. Fix: set "license" to one of ${Object.keys(ALLOWED_LICENSES).join(', ')}.`);
  }
  if (ctx.perTemplateLicense) {
    if (!ctx.metaExplicit.authors) out.push(`${at} ${rel(ctx.metaPath)}: "authors" is required (this source credits each template's own author). Fix: add "authors": [{"name": "…", "url": "https://github.com/…"}].`);
    if (!ctx.metaExplicit.license) out.push(`${at} ${rel(ctx.metaPath)}: "license" is required (one of ${Object.keys(ALLOWED_LICENSES).join(', ')}).`);
  }
  for (const a of ctx.private ? [] : (t.authors ?? [])) {
    if (!/^https?:\/\//.test(a.url ?? '')) out.push(`${at} ${rel(ctx.metaPath)}: author "${a.name}" has no "url". Fix: add a link to the author's profile or site ("url": "https://…").`);
  }

  // The gallery lists the newest templates first, so a missing date would hide a new one at the end.
  if (!ctx.private && !t.added) out.push(`${at} ${rel(ctx.metaPath)}: "added" is required. Fix: add "added": "YYYY-MM-DD", the date the template joins the gallery.`);

  // --- LICENSE file ------------------------------------------------------------------------
  if (ctx.perTemplateLicense && !ctx.private) {
    if (!fs.existsSync(ctx.licensePath)) {
      out.push(`${at} ${rel(ctx.licensePath)} is missing. Fix: add the full text of the ${t.license} license as ${path.basename(ctx.licensePath)} in the template directory.`);
    } else {
      const text = fs.readFileSync(ctx.licensePath, 'utf8');
      const tests = ALLOWED_LICENSES[t.license];
      if (tests && !tests.every((re) => re.test(text))) {
        out.push(`${at} ${rel(ctx.licensePath)} does not look like the ${t.license} license declared in template.json. Fix: paste the standard ${t.license} text (or change "license").`);
      }
    }
  }

  // --- design.md ----------------------------------------------------------------------------
  const md = ctx.designMd;
  if (!hasHeading(md, /fixed[\s-]*stage/i)) out.push(`${at} ${rel(ctx.designPath)} has no heading about the fixed-stage policy. Fix: add a section such as "## Fixed-Stage Policy" (1920×1080 canvas scaled as a whole).`);
  if (!hasHeading(md, /\bCJK\b/)) out.push(`${at} ${rel(ctx.designPath)} has no CJK heading. Fix: add a section such as "## CJK & International Content" (font pairing, weights, line height).`);
  if (!hasHeading(md, /signature\s+(moves|treatments|elements)/i)) out.push(`${at} ${rel(ctx.designPath)} has no "Signature Moves" (or Treatments / Elements) heading. Fix: add that section listing what makes the style recognizable.`);

  // --- template.html -------------------------------------------------------------------------
  const htmlBytes = Buffer.byteLength(ctx.html);
  if (htmlBytes > LIMITS.htmlBytes) out.push(`${at} ${rel(ctx.htmlPath)} is ${kb(htmlBytes)}; the limit is ${kb(LIMITS.htmlBytes)}. Fix: remove embedded data or repeated markup.`);
  const bare = ctx.html.replace(/<!--[\s\S]*?-->/g, '');
  const photos = Array.isArray(t.photos) ? t.photos : [];
  if (!ctx.private && photos.length) out.push(...checkPhotos(ctx, photos, bare, at));
  else if (!ctx.private) {
  if (/<img\b/i.test(bare)) out.push(`${at} ${rel(ctx.htmlPath)} uses <img>. Fix: collection templates use abstract shapes only (CSS, inline SVG); no photos or raster images.`);
  const rasterRef = new RegExp(`(?:url\\(\\s*|\\bsrc\\s*=\\s*|\\bsrcset\\s*=\\s*)["']?(?!data:)[^"')\\s>]*\\.(?:${RASTER_EXT})\\b`, 'i');
  if (rasterRef.test(bare)) out.push(`${at} ${rel(ctx.htmlPath)} references a raster image file. Fix: draw it with CSS or inline SVG instead.`);
  let rasterData = 0;
  for (const m of bare.matchAll(/data:image\/(?:png|jpe?g|gif|webp|avif|bmp)[^"')\s]*/gi)) rasterData += m[0].length;
  if (rasterData > LIMITS.rasterDataUriBytes) out.push(`${at} ${rel(ctx.htmlPath)} embeds ${kb(rasterData)} of raster data: URIs; the limit is ${kb(LIMITS.rasterDataUriBytes)} in total. Fix: use CSS or inline SVG.`);
  for (const a of ctx.assets) {
    if (new RegExp(`\\.(?:${RASTER_EXT})$`, 'i').test(a)) out.push(`${at} asset ${a} is a raster image. Fix: remove it; collection templates use abstract shapes only.`);
  }
  }

  // --- screenshots ----------------------------------------------------------------------------
  const shots = ctx.screenshots;
  if (shots.length !== LIMITS.screenshotCount) {
    out.push(`${at} found ${shots.length} screenshot(s), need exactly ${LIMITS.screenshotCount} named ${t.slug}-1.png … ${t.slug}-3.png in ${rel(ctx.screenshotsDir)}. Fix: run \`npm run screenshots -- --only ${t.slug}\`.`);
  }
  for (const s of shots) {
    const name = rel(s.path);
    if (!/\.png$/i.test(s.file)) { out.push(`${at} ${name} must be a PNG.`); continue; }
    if (s.width !== LIMITS.screenshotSize.width || s.height !== LIMITS.screenshotSize.height) {
      out.push(`${at} ${name} is ${s.width}×${s.height}; it must be ${LIMITS.screenshotSize.width}×${LIMITS.screenshotSize.height}. Fix: regenerate with \`npm run screenshots -- --only ${t.slug}\`.`);
    }
    const bytes = fs.statSync(s.path).size;
    if (bytes > LIMITS.screenshotBytes) out.push(`${at} ${name} is ${kb(bytes)}; the limit is ${kb(LIMITS.screenshotBytes)} each. Fix: simplify the slide or quantize the PNG.`);
  }

  // --- leftover scaffold placeholders -----------------------------------------------------------
  const todoFiles = [
    [ctx.metaPath, fs.readFileSync(ctx.metaPath, 'utf8')],
    [ctx.designPath, md],
    [ctx.htmlPath, ctx.html],
    ...(ctx.perTemplateLicense && !ctx.private && fs.existsSync(ctx.licensePath) ? [[ctx.licensePath, fs.readFileSync(ctx.licensePath, 'utf8')]] : []),
  ];
  for (const [p, text] of todoFiles) {
    const line = text.split(/\r?\n/).findIndex((l) => TODO_RE.test(l));
    if (line >= 0) out.push(`${at} ${rel(p)}:${line + 1} still contains a TODO placeholder from the scaffold. Fix: replace every TODO with real content.`);
  }
  return out;
}
