// License facts of Wikimedia Commons photos, for a person to judge:
//   node check-photo.mjs "File:Name.jpg" ["https://commons.wikimedia.org/wiki/File:Other.jpg" ...]
// Prints license, author, dates, the copyright data embedded in the file, review categories and
// warnings. No warning does not mean "safe": open the source page as well.
const UA = { 'User-Agent': 'license-check/1.0 (generic client)' };
const titles = process.argv.slice(2).map((a) => (a.includes('/wiki/') ? decodeURIComponent(a.split('/wiki/')[1]) : a).replace(/_/g, ' '));
if (!titles.length) { console.error('usage: check-photo.mjs "File:Name.jpg" ...'); process.exit(1); }
const plain = (s) => (s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
let bad = 0;
for (const title of titles) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({ action: 'query', format: 'json', titles: title, prop: 'imageinfo|categories|revisions', iiprop: 'timestamp|user|extmetadata|metadata|size', cllimit: '100', rvprop: 'content', rvslots: 'main' });
  let j;
  for (let i = 0; i < 8 && !j?.query; i++) { try { j = await (await fetch(u, { headers: UA })).json(); } catch { /* busy or offline */ } if (!j?.query) await new Promise((r) => setTimeout(r, 4000)); }
  const page = Object.values(j?.query?.pages ?? {})[0];
  if (!page?.imageinfo) { console.log(`\n${title}\n  NOT FOUND or no answer`); bad++; continue; }
  const ii = page.imageinfo[0], ext = ii.extmetadata ?? {}, meta = Object.fromEntries((ii.metadata ?? []).map((m) => [m.name, m.value]));
  const cats = (page.categories ?? []).map((c) => c.title.replace('Category:', ''));
  const source = (page.revisions?.[0]?.slots?.main?.['*'] ?? '').match(/\|\s*source\s*=\s*([^\n]*)/i)?.[1] ?? '';
  const author = plain(ext.Artist?.value), license = ext.LicenseShortName?.value ?? '?', taken = plain(ext.DateTimeOriginal?.value);
  const embedded = [meta.Artist, meta.Copyright].filter((v) => typeof v === 'string' && v.trim()).join(' / ');
  const warn = [];
  if (!/^(CC0|Public domain)/i.test(license)) warn.push(`license is ${license}, not CC0 or public domain`);
  if (!author || /unknown|anonymous/i.test(author)) warn.push('no named photographer');
  if (embedded && !author.toLowerCase().split(/\W+/).some((w) => w.length > 2 && embedded.toLowerCase().includes(w))) warn.push(`embedded copyright names someone else: ${embedded}`);
  if (/unsplash/i.test(source + title) && !(taken.slice(0, 10) < '2017-06-05')) warn.push('Unsplash: must be published before 2017-06-05 to be CC0');
  if (/pixabay/i.test(source) && !(ii.timestamp.slice(0, 10) < '2019-01-09')) warn.push('Pixabay: check that it was published before 2019-01-09');
  if (cats.some((c) => /deletion|copyright violation|missing permission|disputed/i.test(c))) warn.push('the page has a dispute or deletion notice');
  bad += warn.length ? 1 : 0;
  console.log(`\n${title}  ${ii.width}x${ii.height}\n  license   ${license}\n  author    ${author}\n  date      ${taken || '?'}  uploaded ${ii.timestamp.slice(0, 10)} by ${ii.user}\n  embedded  ${embedded || '-'}\n  source    ${source.slice(0, 140)}\n  review    ${cats.filter((c) => /review|unsplash|pixabay|self-published|featured/i.test(c)).join('; ') || '-'}\n  ${warn.length ? 'WARNING   ' + warn.join('\n  WARNING   ') : 'no warnings; still open the source page'}`);
}
process.exitCode = bad ? 1 : 0;
