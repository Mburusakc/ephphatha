// WCAG AA contrast audit of every text colour pair in every state, run on dist/. usage: node tests/contrast.mjs [prot1|prot2]
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launchChrome, newPage, sleep } from '../scripts/lib/cdp.mjs';
const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');   // run `node scripts/build.mjs` first
const only = process.argv.slice(2).filter(a => /^prot[12]$/.test(a));
const SKINS = only.length ? only : ['prot1', 'prot2'];
const server = await serve({ '/ephphatha-preview/': DIST }, 8796);
const chrome = await launchChrome(9340);

const AUDIT = `(() => {
  const parse = s => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  function bgOf(el) {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none' && !/^linear-gradient|radial-gradient/.test(cs.backgroundImage) ) return { complex: true };
      const c = parse(cs.backgroundColor);
      if (c && c[3] > 0) { stack.push(c); if (c[3] >= 1) break; }
    }
    let base = [255, 255, 255, 1];
    if (!stack.length || stack[stack.length - 1][3] < 1) base = parse(getComputedStyle(document.documentElement).backgroundColor); if (!base || base[3] === 0) base = [255, 255, 255, 1];
    return { color: stack.reverse().reduce((acc, c) => over(c, acc), base) };
  }
  const out = [], seen = new Set();
  const scopeSel = SCOPE;
  const roots = scopeSel ? [...document.querySelectorAll(scopeSel)] : [document.body];
  for (const root of roots) {
    const all = [root, ...root.querySelectorAll('*')];
    for (const el of all) {
      if (!el.childNodes) continue;
      const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
      if (!txt) continue;
      if (el.closest('template, script, style, [hidden], .sr, .skip')) continue;
      if (!scopeSel && el.closest('.layer, .menu')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || !el.getClientRects().length) continue;
      if (el.closest('.hero__media')) continue;
      const fg0 = parse(cs.color); if (!fg0) continue;
      const bg = bgOf(el); if (bg.complex) { continue; }
      const fg = fg0[3] < 1 ? over(fg0, bg.color) : fg0;
      const r = ratio(fg, bg.color);
      const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const need = large ? 3 : 4.5;
      if (r < need) {
        const key = el.className + '|' + cs.color + '|' + bg.color.join(',');
        if (seen.has(key)) continue; seen.add(key);
        out.push({ sel: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\\s+/).join('.'), text: txt.slice(0, 40), fg: cs.color, bg: 'rgb(' + bg.color.map(Math.round).join(',') + ')', ratio: Math.round(r * 100) / 100, need, size });
      }
    }
  }
  // placeholders
  for (const i of document.querySelectorAll('input[placeholder]')) {
    if (!i.getClientRects().length || i.closest('[hidden]')) continue;
    const ph = parse(getComputedStyle(i, '::placeholder').color), b = bgOf(i);
    if (ph && b.color) { const r = ratio(ph[3] < 1 ? over(ph, b.color) : ph, b.color); if (r < 4.5) out.push({ sel: 'input::placeholder#' + i.id, text: i.placeholder, ratio: Math.round(r * 100) / 100, need: 4.5 }); }
  }
  return out;
})()`;

async function audit(p, scope, label) {
  const res = await p.eval(AUDIT.replace('SCOPE', JSON.stringify(scope)));
  console.log(`  ${label}: ${res.length ? res.length + ' below threshold' : 'all text passes'}`);
  res.forEach(r => console.log('     ', JSON.stringify(r)));
  return res.length;
}

let total = 0;
for (const skin of SKINS) {
  console.log(`\n==== ${skin} ====`);
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const p = await newPage(9340);
    await p.viewport(w, 900, 1, mobile);
    await p.media([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto(`http://127.0.0.1:8796/ephphatha-preview/${skin}/`, { wait: 500 });
    console.log(` @${w}`);
    await p.eval(`document.querySelectorAll('[data-acc-item]').forEach(i => i.classList.add('is-open')); document.querySelector('[data-toggle-list]') && document.querySelector('[data-toggle-list]').click()`);
    await sleep(300);
    total += await audit(p, null, 'page');
    // pick a language of each kind so the info panel is audited too
    await p.eval(`document.querySelector('[data-lang="Français"]').click()`); await sleep(100);
    total += await audit(p, '#lang-info', 'language info (available)');
    await p.eval(`document.querySelector('[data-lang="Lingala"]').click()`); await sleep(100);
    total += await audit(p, '#lang-info', 'language info (soon)');
    if (mobile) { await p.eval(`document.querySelector('.hdr [data-menu-toggle]').click()`); await sleep(500); total += await audit(p, '#menu', 'menu'); await p.eval(`document.querySelector('#menu [data-menu-toggle]').click()`); await sleep(400); }
    await p.eval(`document.querySelector('[data-service-open="mentorship"]').click()`); await sleep(500);
    total += await audit(p, '#service-sheet .sheet', 'service sheet (mentorship)');
    await p.eval(`document.querySelector('#service-sheet .sheet__close').click()`); await sleep(400);
    await p.eval(`(()=>{const e=document.querySelector('[data-service-open="events"]'); e.click()})()`); await sleep(500);
    total += await audit(p, '#service-sheet .sheet', 'service sheet (soon)');
    await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); await sleep(600);
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(200);
    total += await audit(p, '#trial .sheet', 'notify dialog with errors');
    await p.eval(`document.querySelector('#trial .sheet__close').click()`); await sleep(400);
    await p.eval(`document.querySelector('[data-service-open="mentorship"]').click()`); await sleep(500);
    await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); await sleep(600);
    await p.eval(`document.querySelector('[data-next]').click()`); await sleep(200);
    total += await audit(p, '#trial .sheet', 'trial step 1 with errors');
    await p.eval(`document.querySelector('input[name=langs][value="Anglais"]').click(); document.querySelector('input[name=goal][value="Voyage"]').click(); document.querySelector('[data-next]').click()`); await sleep(200);
    await p.eval(`(()=>{const s=(id,v)=>{const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true}))}; s('trial-name','Jean Test'); s('trial-phone','+243823960150')})()`);
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(1200);
    total += await audit(p, '#trial .sheet', 'trial success');
    if (skin === 'prot2') {
      await p.eval(`document.querySelector('#trial .sheet__close').click()`); await sleep(400);
      await p.eval(`document.querySelector('[data-lang="Français"]').click()`); await sleep(150);
      total += await audit(p, '#rappel', 'CTA card with language mirror');
    }
    await p.close();
  }
}
console.log(`\nTOTAL below threshold: ${total}`);
chrome.close(); server.close();
