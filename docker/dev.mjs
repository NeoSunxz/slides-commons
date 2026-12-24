#!/usr/bin/env node
// 容器内的开发循环：首次构建 → 起静态服务 → 源文件变更时自动重建（浏览器刷新即可见）。
// 构建先写到 .site-next，成功后才整体替换 site/，所以构建失败时仍然服务上一个可用版本。

import { spawn } from 'node:child_process';
import { watch, rmSync, renameSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'site');
const TMP = path.join(ROOT, '.site-next');
const WATCHED = ['sources', 'src', 'kits', 'collections', 'upstream', 'scripts'];

const build = () =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/build.mjs', '--out', TMP, ...process.argv.slice(2)], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    child.on('exit', (code) => {
      if (code !== 0) return resolve(false);
      rmSync(OUT, { recursive: true, force: true });
      renameSync(TMP, OUT);
      resolve(true);
    });
  });

let building = false;
let queued = false;

async function rebuild() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  const started = Date.now();
  const ok = await build();
  building = false;
  console.log(ok ? `[dev] rebuilt in ${Date.now() - started} ms` : '[dev] build failed; still serving the last good site');
  if (queued) {
    queued = false;
    rebuild();
  }
}

console.log('[dev] first build');
if (!(await build())) {
  console.error('[dev] first build failed, not serving');
  process.exit(1);
}

await import(pathToFileURL(path.join(ROOT, 'scripts/serve.mjs')).href);

let timer;
for (const dir of WATCHED) {
  watch(path.join(ROOT, dir), { recursive: true }, (_event, file) => {
    if (!file || file.includes('node_modules') || file.endsWith('~') || file.endsWith('.swp')) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 400);
  });
}
console.log(`[dev] watching ${WATCHED.join(', ')}`);
