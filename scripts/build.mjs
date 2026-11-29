// Builds the two design prototypes into dist/prot1 and dist/prot2 (one self-contained folder each).
//   node scripts/build.mjs            # build both
//   node scripts/build.mjs prot2      # build one
// CSS and JS are inlined; fonts and images are copied next to index.html under assets/. Nothing is fetched from
// another site, except *.posthog.com when analytics is enabled (src/shared/analytics.mjs).
// Guards: every page must be self-contained. prot2 is the live site: indexable, real title, og:url on
// ephphatha.africa. prot1 stays a prototype: noindex, "[PROTOTYPE]" title.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dictionaryScript } from '../content/i18n.mjs';
import { SITE } from '../content/content.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SKINS = ['prot1', 'prot2'];
const LIVE = new Set(['prot2']);   // skins published as the real site (indexable, og:url on SITE.url)
const only = process.argv.slice(2).filter(a => SKINS.includes(a));

const fail = msg => { console.error('build: ' + msg); process.exit(1); };
const read = p => readFileSync(join(ROOT, p), 'utf8');

const stripCss = css => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\n\s*\n+/g, '\n')
  .replace(/^[ \t]+/gm, '')
  .trim();

const JS = read('src/shared/common.js');
const I18N = { engine: read('src/shared/i18n.js'), dictionary: dictionaryScript() };   // used by the skins that offer FR | EN | PT (prot2)
const BASE = read('src/shared/base.css');

for (const skin of only.length ? only : SKINS) {
  const { page } = await import(pathToFileURL(join(ROOT, 'src', skin, 'page.mjs')).href);
  const css = stripCss(BASE + '\n' + read(`src/${skin}/style.css`));
  const html = page({ css, js: JS, i18n: I18N });

  // ---- guards
  if (LIVE.has(skin)) {
    if (/<title>\[PROTOTYPE\]/.test(html)) fail(`${skin}: live page keeps the [PROTOTYPE] title`);
    if (/name="robots"[^>]*noindex/.test(html)) fail(`${skin}: live page is noindex`);
    if (!html.includes(`<meta property="og:url" content="${SITE.url}/">`)) fail(`${skin}: og:url is not ${SITE.url}/`);
  } else {
    if (!html.includes('<meta name="robots" content="noindex, nofollow">')) fail(`${skin}: not noindex`);
    if (!/<title>\[PROTOTYPE\] /.test(html)) fail(`${skin}: title is not marked [PROTOTYPE]`);
  }
  if (JS.includes('</script') || I18N.engine.includes('</script')) fail('a script contains </script');
  const POSTHOG = /(^|\.)posthog\.com$/i;   // the only external host allowed: PostHog analytics
  const external = [...html.matchAll(/<(?:img|script|link|source|iframe)\b[^>]*?\b(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1])
    .filter(u => { try { return !POSTHOG.test(new URL(u).hostname); } catch (e) { return true; } });
  if (external.length) fail(`${skin}: loads external resources: ${external.join(', ')}`);
  const rootRel = [...html.matchAll(/\b(?:src|srcset|href)="\/(?!\/)/g)];
  if (rootRel.length) fail(`${skin}: root-relative path found (would escape /ephphatha-preview/${skin}/)`);
  const cssUrls = [...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/["']/g, '')).filter(u => !u.startsWith('assets/') && !u.startsWith('data:'));
  if (cssUrls.length) fail(`${skin}: CSS url() outside assets/: ${cssUrls.join(', ')}`);

  // ---- output
  const out = join(DIST, skin);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'assets'), { recursive: true });
  writeFileSync(join(out, 'index.html'), html);

  const used = new Set([...(html).matchAll(/assets\/(?:img|fonts)\/[\w.\-]+\.(?:webp|png|jpg|woff2)/g)].map(m => m[0]));
  for (const f of ['assets/favicon-32.png', 'assets/apple-touch-icon.png', `assets/og/${skin}.jpg`]) {
    if (existsSync(join(ROOT, f))) used.add(f); else if (f.includes('/og/')) console.warn(`build: ${f} missing (share preview image)`);
  }
  for (const f of [...used]) {                       // the fonts are SIL OFL 1.1: each licence text travels with its font
    const m = f.match(/^assets\/fonts\/(.+)-latin-wght-normal\.woff2$/);
    if (m) used.add(`assets/fonts/LICENSE-${m[1]}.txt`);
  }
  for (const f of used) {
    const src = join(ROOT, f);
    if (!existsSync(src)) fail(`${skin}: missing file ${f}`);
    const dest = f.includes('/og/') ? join(out, 'assets', 'og-image.jpg') : join(out, f);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(src, dest);
  }
  const kb = n => (n / 1024).toFixed(1) + ' KB';
  let total = 0;
  for (const f of used) total += statSync(join(ROOT, f)).size;
  console.log(`${skin}: index.html ${kb(Buffer.byteLength(html))} + ${used.size} files ${kb(total)} -> ${out}`);
}
