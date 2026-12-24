// Folds dist/ into a single HTML file you can open or host anywhere: npm run build && node tools/onefile.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
let html = readFileSync('dist/index.html', 'utf8');
const css = html.match(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+)"[^>]*>/);
const js = html.match(/<script type="module"[^>]*src="\.\/(assets\/[^"]+)"[^>]*><\/script>/);
let style = readFileSync(`dist/${css[1]}`, 'utf8');
style = style.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, '');
style = style.replace(/url\(\.?\/?([^)'"]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(`dist/assets/${f.split('/').pop()}`).toString('base64')})`);
const code = readFileSync(`dist/${js[1]}`, 'utf8').replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--');
const icon = `data:image/svg+xml;base64,${readFileSync('public/icon.svg').toString('base64')}`;
html = html.replace(css[0], () => `<style>${style}</style>`).replace(js[0], '').replace(/<link rel="manifest"[^>]*>/, '').replace('./icon.svg', icon);
html = html.replace('</body>', () => `<script type="module">${code}</script>\n  </body>`);
html = html.replace('</title>', '</title>\n    <meta name="claude:search" content="Capsule Moon, an original anime gacha game played in the browser. The player drags a crank on a giant capsule machine to collect ten market keepers, raises them, reads a visual-novel story and fights turn-based battles with timed hits. Set on a 3D rooftop night market under a moon shaped like a toy capsule.">');
mkdirSync('onefile', { recursive: true });
writeFileSync('onefile/index.html', html);
console.log(`onefile/index.html, ${(html.length / 1e6).toFixed(2)} MB`);
