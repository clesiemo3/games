// Packs the built game into one HTML file that opens without a server.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
let html = readFileSync('dist/index.html', 'utf8');
const files = readdirSync('dist/assets'), read = end => readFileSync('dist/assets/' + files.find(f => f.endsWith(end)), 'utf8');
html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${read('.css')}</style>`).replace(/<script type="module"[^>]*><\/script>/, '');
html = html.replace('</body>', () => `<script type="module">${read('.js').replaceAll('</script', '<\\/script')}</script></body>`);
writeFileSync('dist/catnap-quilt.html', html);
console.log(`dist/catnap-quilt.html, ${(html.length / 1e6).toFixed(1)} MB`);
