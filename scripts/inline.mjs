// Turns the Vite build into ONE self-contained HTML file that opens by double-click (file://),
// can be uploaded to a course site, or emailed. Browsers refuse to load module script files from
// disk, so the script, stylesheet and fonts are inlined.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
let html = readFileSync(join(dist, 'index.html'), 'utf8');

html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/, (_, file) => {
  const js = readFileSync(join(dist, file), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">\n${js}\n</script>`;
});
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (_, file) => {
  const css = readFileSync(join(dist, file), 'utf8');
  if (/url\(\.?\/?assets\//.test(css)) throw new Error('CSS still references external assets; raise assetsInlineLimit.');
  return `<style>\n${css}\n</style>`;
});
if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('Inlining failed: external asset references remain.');

const out = join(root, 'Sports-and-Society.html');
writeFileSync(out, html);
console.log(`Single-file site written: ${out} (${(html.length / 1024).toFixed(0)} KB)`);
