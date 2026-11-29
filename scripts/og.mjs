// Renders the two 1200x630 share images (link previews in WhatsApp, Facebook, LinkedIn…) into assets/og/.
//   node scripts/og.mjs
// prot2 is the live site: its card carries no "Prototype" mark. prot1 stays a prototype and says so.
import { mkdirSync, statSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome, newPage } from './lib/cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets', 'og');
mkdirSync(OUT, { recursive: true });
const u = rel => pathToFileURL(join(ROOT, rel)).href;

const fonts = `
@font-face { font-family: "Plus Jakarta Sans"; src: url(${u('assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2')}) format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Manrope"; src: url(${u('assets/fonts/manrope-latin-wght-normal.woff2')}) format("woff2"); font-weight: 200 800; }
@font-face { font-family: "Inter Tight"; src: url(${u('assets/fonts/inter-tight-latin-wght-normal.woff2')}) format("woff2"); font-weight: 100 900; }
*{box-sizing:border-box;margin:0} html,body{width:1200px;height:630px;overflow:hidden}`;

const CARDS = {
  prot1: `<style>${fonts}
body{background:#0e1116;color:#f2efe8;font-family:"Manrope",sans-serif;position:relative}
.glow{position:absolute;right:-140px;top:-200px;width:820px;height:820px;background:radial-gradient(closest-side,rgba(211,175,55,.2),transparent)}
.brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:16px}
.mark{width:46px;height:46px;border:2.5px solid #d3af37;border-radius:50%;display:grid;place-items:center;color:#d3af37;font:800 22px "Plus Jakarta Sans"}
.name{font:700 22px "Plus Jakarta Sans";letter-spacing:.22em}
.tag{position:absolute;right:64px;top:56px;padding:10px 20px;border:1.5px solid #3a3422;border-radius:99px;background:#1a1710;color:#e1c564;font:700 17px "Manrope";letter-spacing:.14em;text-transform:uppercase;z-index:2}
h1{position:absolute;left:64px;top:152px;width:620px;font:800 60px/1.06 "Plus Jakarta Sans";letter-spacing:-.03em}
h1 em{display:block;color:#d3af37;font-style:normal}
p{position:absolute;left:64px;top:452px;width:600px;font:400 28px/1.4 "Manrope";color:#a4a8b1}
.foot{position:absolute;left:64px;bottom:44px;font:600 20px "Manrope";color:#8e929d}
.photo{position:absolute;right:64px;top:128px;width:420px;height:440px;border-radius:36px;border:1px solid #2b2f3a;overflow:hidden}
.photo img{width:100%;height:100%;object-fit:cover;object-position:28% 50%}
.photo:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(14,17,22,.65))}
.stat{position:absolute;left:24px;bottom:24px;z-index:2;background:rgba(14,17,22,.82);border-radius:20px;padding:14px 22px}
.stat b{display:block;color:#d3af37;font:800 30px "Plus Jakarta Sans"} .stat span{font:500 16px "Manrope";color:#a4a8b1}
</style><div class="glow"></div>
<div class="brand"><span class="mark">E</span><span class="name">EPHPHATHA</span></div>
<div class="tag">Prototype · Nuit &amp; or</div>
<h1>Apprenez comme un enfant. <em>Parlez comme un adulte.</em></h1>
<p>Mentorat et coaching linguistique à Kinshasa.</p>
<div class="foot">Ce n’est pas le site officiel</div>
<div class="photo"><img src="${u('assets/img/mentorat-1400.webp')}"><div class="stat"><b>1:1</b><span>Suivi personnalisé</span></div></div>`,

  prot2: `<style>${fonts}
body{background:#f4ebdc;color:#594d44;font-family:"Plus Jakarta Sans",sans-serif;position:relative}
.word{position:absolute;left:64px;top:34px;font:800 40px "Plus Jakarta Sans";letter-spacing:-.045em;color:#1e3d2b}
.word i{color:#a9472a;font-style:normal}
.tag{position:absolute;right:64px;top:42px;padding:9px 20px;border:2px solid #1e3d2b;border-radius:99px;color:#1e3d2b;font:700 17px "Plus Jakarta Sans";letter-spacing:.06em;text-transform:uppercase}
.card{position:absolute;left:36px;right:36px;top:104px;bottom:36px;border-radius:48px;background:#1e3d2b;overflow:hidden}
.card:before{content:"";position:absolute;left:-180px;bottom:-260px;width:620px;height:620px;background:radial-gradient(closest-side,rgba(169,71,42,.3),transparent)}
.pill{position:absolute;left:56px;top:48px;padding:10px 20px 9px;border-radius:99px;background:#d9a444;color:#1e3d2b;font:700 20px "Plus Jakarta Sans"}
h1{position:absolute;left:56px;top:112px;width:500px;font:800 56px/1.02 "Inter Tight";letter-spacing:-.03em;color:#f4ebdc}
.cta{position:absolute;left:56px;bottom:48px;display:flex;align-items:center;gap:34px;padding:8px 8px 8px 30px;border-radius:99px;background:#a9472a;color:#fff9f1;font:700 22px "Plus Jakarta Sans"}
.cta b{width:46px;height:46px;border-radius:50%;background:#f4ebdc;color:#a9472a;display:grid;place-items:center;font:700 24px "Plus Jakarta Sans"}
.photo{position:absolute;right:40px;top:65px;width:500px;height:360px;border-radius:34px;overflow:hidden;background:#2d503a}
.photo img{width:100%;height:100%;object-fit:cover;object-position:70% 40%}
</style><div class="word">ephphatha<i>.</i></div><div class="tag">Mentorat linguistique</div>
<div class="card"><div class="pill">Be opened</div>
<h1>Apprenez comme un enfant, exprimez-vous comme un adulte.</h1>
<div class="cta">Réserver un essai gratuit <b>→</b></div>
<div class="photo"><img src="${u('assets/img/hero-mentor-1400.webp')}"></div></div>`,
};

const chrome = await launchChrome(9342);
try {
  const page = await newPage(9342);
  await page.viewport(1200, 630, 1);
  const tmp = mkdtempSync(join(tmpdir(), 'eph-og-'));
  for (const [id, body] of Object.entries(CARDS)) {
    const file = join(tmp, `${id}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8">${body}`);
    await page.goto(pathToFileURL(file).href, { wait: 500 });
    let quality = 88, path = join(OUT, `${id}.jpg`);
    await page.shot(path, { format: 'jpeg', quality });
    while (statSync(path).size > 220 * 1024 && quality > 60) { quality -= 6; await page.shot(path, { format: 'jpeg', quality }); }
    console.log(`${id}.jpg  ${(statSync(path).size / 1024).toFixed(0)} KB  (quality ${quality})`);
  }
  await page.close();
} finally { chrome.close(); }
