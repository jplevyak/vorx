import { mkdirSync, readFileSync, writeFileSync, watch } from 'node:fs';
import { gzipSync } from 'node:zlib';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const dev = process.argv.includes('--dev');
// Dev builds (unminified, inline source map) go to their own folder so dist/ only ever holds a production build
const outName = dev ? 'dist-dev' : 'dist';
const distDir = path.join(root, outName);
const serve = process.argv.includes('--serve');
const port = Number(process.env.PORT || 8080);

const minWgsl = (s) =>
  s
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{}()\[\];,:=+\-*\/<>&|!%@]) ?/g, '$1')
    .trim();

async function buildOnce() {
  const t0 = performance.now();
  mkdirSync(distDir, { recursive: true });

  const workerRes = await esbuild.build({
    entryPoints: [path.join(srcDir, 'world', 'chunkWorker.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    minify: !dev,
    legalComments: 'none',
  });
  const workerJs = workerRes.outputFiles[0].text;

  const result = await esbuild.build({
    entryPoints: [path.join(srcDir, 'main.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    legalComments: 'none',
    define: { __CHUNK_WORKER_SRC__: JSON.stringify(workerJs) },
  });

  let js = result.outputFiles[0].text;
  if (!dev) {
    js = js.replace(/\/\*wgsl\*\/`([^`]*)`/g, (_, w) => '`' + minWgsl(w) + '`');
  }

  const tpl = readFileSync(path.join(srcDir, 'template.html'), 'utf8');
  const css = readFileSync(path.join(srcDir, 'ui', 'hud.css'), 'utf8');
  const cssText = dev
    ? css
    : esbuild.transformSync(css, { loader: 'css', minify: true }).code.trim();

  let html = tpl
    .replace('/*STYLE*/', () => cssText)
    .replace('/*SCRIPT*/', () => js);

  if (!dev) {
    html = html.replace(/>\s+</g, '><');
  }

  const outPath = path.join(distDir, 'index.html');
  writeFileSync(outPath, html);
  const gz = gzipSync(Buffer.from(html), { level: 9 }).length;
  const ms = (performance.now() - t0).toFixed(0);
  console.log(
    `[vorx] built ${outName}/index.html (${(html.length / 1024).toFixed(1)} kB${dev ? ' dev' : ''}, ${(gz / 1024).toFixed(1)} kB gzip) in ${ms} ms`,
  );
}

await buildOnce();

if (serve) {
  let timer = null;
  watch(srcDir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      buildOnce().catch((e) => console.error('[vorx] build error:', e));
    }, 80);
  });

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(readFileSync(path.join(distDir, 'index.html')));
      return;
    }
    if (urlPath === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[vorx] dev server running at http://127.0.0.1:${port}`);
  });
}
