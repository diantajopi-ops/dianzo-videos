// Render scene/index.html frame per frame lewat Chromium headless, lalu gabung jadi MP4 9:16.
// Pakai: node render.mjs [--fps 30] [--out out/video.mp4] [--still 12.3,20] [--from 0 --to 46]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// playwright terpasang global; require (bukan import) ikut NODE_PATH
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const fps = +arg('fps', 30), out = arg('out', join(ROOT, 'out', 'video.mp4')), still = arg('still');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };

// Server statis kecil: modul ES tidak bisa dimuat dari file://
const server = http.createServer(async (req, res) => {
  const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }).end(await readFile(p)); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/scene/index.html`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => m.type() === 'error' && console.error('console:', m.text()));
await page.goto(url);
await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
const duration = await page.evaluate(async () => (await import('./timeline.js')).DURATION);
const stage = await page.$('#stage');
const grab = async (t, file) => { await page.evaluate(t => window.frame(t), t); await stage.screenshot({ path: file }); };

await mkdir(join(ROOT, 'out'), { recursive: true });
if (still) {
  for (const t of still.split(',').map(Number)) { const f = join(ROOT, 'out', `still-${t}.png`); await grab(t, f); console.log(f); }
} else {
  const dir = join(ROOT, 'out', 'frames'); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  const from = +arg('from', 0), to = +arg('to', duration), n = Math.round((to - from) * fps), t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await grab(from + i / fps, join(dir, `f${String(i).padStart(5, '0')}.png`));
    if (i % 30 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)} s/frame`);
  }
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', join(dir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', out], { stdio: 'inherit' });
  if (r.status) throw new Error('ffmpeg gagal');
  await writeFile(join(ROOT, 'out', 'duration.txt'), String(to - from));
  console.log(out);
}
await browser.close(); server.close();
