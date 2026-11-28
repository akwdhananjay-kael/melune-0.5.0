// Bundles the source modules into one self-contained page.
//   node build.mjs   ->  dist/index.html (standalone), dist/artifact.html (fragment for the Artifact host)
import fs from 'node:fs';
const r = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const css = r('style.css') + '\n' + r('app.css');
const MODULES = ['data.js', 'shared/rights.js', 'shared/catalogue.js', 'shared/providers.js', 'core.js', 'mascots.js', 'tags.js', 'store.js', 'engine.js', 'library.js', 'sources.js', 'account.js', 'stats.js', 'state.js', 'views1.js', 'views2.js', 'app.js'];
const js = MODULES.filter(f => fs.existsSync(new URL(f, import.meta.url))).map(r).join('\n');
if (js.includes('</script')) throw new Error('script terminator inside bundle');
const EMBLEM = 'data:image/png;base64,' + fs.readFileSync(new URL('pwa/emblem-small.png', import.meta.url)).toString('base64');
const fill = t => t.replace('/*{{CSS}}*/', () => css).replace('/*{{JS}}*/', () => js).split('__EMBLEM__').join(EMBLEM);
fs.mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('dist/index.html', import.meta.url), fill(r('index.src.html')));
fs.writeFileSync(new URL('dist/artifact.html', import.meta.url), fill(r('artifact.src.html')));
for (const f of ['manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png', 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png', 'emblem.png', 'icon.svg']) fs.copyFileSync(new URL('pwa/' + f, import.meta.url), new URL('dist/' + f, import.meta.url));
console.log('built', (fill(r('index.src.html')).length / 1024).toFixed(0) + ' KB');
