// Text to image through RunningHub (runninghub.cn). Generating costs money: run `price` first and
// get the user's approval for the number of pictures and the total.
//   node gen-images.mjs price  shots.json                      price of every shot, generates nothing
//   node gen-images.mjs run    shots.json --only id1,id2       generate the named shots
//   node gen-images.mjs resume shots.json                      fetch paid results of an interrupted run
// shots.json: [{ "id": "pot", "prompt": "…", "width": 1920, "height": 1080 }]
// Options: --out <dir> (default: images next to shots.json), --model <route>
// Key: RUNNINGHUB_API_KEY, or ~/.config/runninghub/api_key. It is never printed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HOST = 'https://www.runninghub.cn/openapi/v2/';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const [mode, file] = args;
if (!['price', 'run', 'resume'].includes(mode) || !file) { console.error('usage: gen-images.mjs price|run|resume shots.json [--only a,b] [--out dir] [--model route]'); process.exit(1); }
const shots = JSON.parse(fs.readFileSync(file, 'utf8'));
const out = path.resolve(opt('out', path.join(path.dirname(file), 'images')));
const route = opt('model', 'seedream-v5.5/text-to-image');
const only = (opt('only', '') || '').split(',').filter(Boolean);
const unknown = only.filter((id) => !shots.some((s) => s.id === id));
if (unknown.length) { console.error('unknown id:', unknown.join(', ')); process.exit(1); }
if (mode === 'run' && !only.length) { console.error('name the shots with --only, so that nothing is paid for by accident'); process.exit(1); }

const keyFile = path.join(os.homedir(), '.config', 'runninghub', 'api_key');
const key = process.env.RUNNINGHUB_API_KEY?.trim() || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '');
if (!key) { console.error(`no key: set RUNNINGHUB_API_KEY or write it to ${keyFile} (do not paste it into a chat)`); process.exit(2); }

async function call(p, body) {
  const r = await fetch(HOST + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  const t = await r.text();
  try { return JSON.parse(t); } catch { return { errorMessage: `HTTP ${r.status}` }; }
}
const bodyOf = (s) => ({ prompt: s.prompt, width: s.width ?? 1920, height: s.height ?? 1080 });
const log = path.join(out, 'tasks.jsonl');
const note = (o) => fs.appendFileSync(log, JSON.stringify(o) + '\n');
async function collect(id, taskId) {
  let r = {};
  for (let i = 0; i < 100 && !['SUCCESS', 'FAILED'].includes(r.status); i++) { await new Promise((q) => setTimeout(q, 4000)); r = await call('query', { taskId }).catch(() => ({})); }
  if (r.status !== 'SUCCESS') { console.log(id, r.status ?? 'still running, use resume', r.errorMessage ?? ''); return; }
  for (const [i, f] of (r.results ?? []).entries()) {
    const to = path.join(out, `${id}${i ? `-${i}` : ''}.${f.outputType || 'png'}`);
    fs.writeFileSync(to, Buffer.from(await (await fetch(f.url)).arrayBuffer()));
    console.log(id, 'saved', to);
  }
  note({ id, taskId, done: true });
}

if (mode === 'price') {
  let sum = 0;
  for (const s of shots.filter((q) => !only.length || only.includes(q.id))) {
    const r = await call(`price-preview/${route}`, bodyOf(s));
    sum += r.estimatedPrice ?? 0;
    console.log(s.id.padEnd(20), r.priceText || (r.estimatedPrice !== undefined ? `${r.estimatedPrice} ${r.currency ?? ''}` : r.errorMessage || r.errorCode || '?'));
  }
  console.log('total', sum.toFixed(2));
} else if (mode === 'run') {
  fs.mkdirSync(out, { recursive: true });
  for (const s of shots.filter((q) => only.includes(q.id))) {
    const t = await call(route, bodyOf(s));
    if (!t.taskId) { console.log(s.id, 'not accepted:', t.errorCode ?? '', t.errorMessage ?? ''); continue; }
    note({ id: s.id, taskId: t.taskId, model: route, date: new Date().toISOString().slice(0, 10), prompt: s.prompt });
    await collect(s.id, t.taskId);
  }
} else {
  const rows = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const done = new Set(rows.filter((r) => r.done).map((r) => r.taskId));
  const open = rows.filter((r) => !r.done && !done.has(r.taskId));
  if (!open.length) console.log('nothing to fetch');
  for (const r of open) await collect(r.id, r.taskId);
}
