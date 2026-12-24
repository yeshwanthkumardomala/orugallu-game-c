// npm run build:single -> release/Orugallu - The Last Empire.html : one file that plays by double-clicking.
import { build } from 'vite'; import fs from 'fs'; import path from 'path';
const out = '.single'; await build({ configFile: false, base: './', publicDir: false, logLevel: 'warn', build: { outDir: out, emptyOutDir: true, target: 'es2022', assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 5000 } });
let html = fs.readFileSync(out + '/index.html', 'utf8'); const js = fs.readdirSync(out + '/assets').find(f => f.endsWith('.js')), css = fs.readdirSync(out + '/assets').find(f => f.endsWith('.css'));
const A = {}; for (const d of ['m', 't', 'a', 'v']) for (const f of fs.readdirSync('public/assets/' + d)) A[`${d}/${f}`] = fs.readFileSync(path.join('public/assets', d, f)).toString('base64');
html = html.replace(/<script[^>]*src=[^>]*><\/script>/, '').replace(/<link[^>]*stylesheet[^>]*>/, '').replace('</head>', () => `<style>${fs.readFileSync(`${out}/assets/${css}`, 'utf8')}</style></head>`)
  .replace('</body>', () => `<script>globalThis.__ASSETS__=${JSON.stringify(A)}</script><script type="module">${fs.readFileSync(`${out}/assets/${js}`, 'utf8').replace(/<\/script/g, '<\\/script')}</script></body>`);
fs.mkdirSync('release', { recursive: true }); fs.writeFileSync('release/Orugallu - The Last Empire.html', html); fs.rmSync(out, { recursive: true }); console.log('release/Orugallu - The Last Empire.html', (html.length / 1048576).toFixed(1), 'MB');
