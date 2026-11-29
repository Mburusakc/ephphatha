// Browser QA for the two prototypes, run on dist/ (or on a published address: QA_BASE=https://.../ephphatha-preview/).
// usage: node tests/qa.mjs [prot1|prot2]
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launchChrome, newPage, sleep } from '../scripts/lib/cdp.mjs';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');   // run `node scripts/build.mjs` first
const LIVE = process.env.QA_BASE || '';                       // e.g. https://mjg-tech.github.io/ephphatha-preview/ to test the published pages
const BASE = LIVE || 'http://127.0.0.1:8794/ephphatha-preview/';
const HOST = new URL(BASE).host;
const only = process.argv.slice(2).filter(a => /^prot[12]$/.test(a));
const SKINS = only.length ? only : ['prot1', 'prot2'];

const server = LIVE ? { close() {} } : await serve({ '/ephphatha-preview/': DIST }, 8794);
const chrome = await launchChrome(9338);
let pass = 0, fail = 0;
const failures = [];
function t(cond, msg, extra = '') {
  if (cond) { pass++; console.log('  ok   ' + msg); }
  else { fail++; failures.push(msg + (extra ? '  → ' + extra : '')); console.log('  FAIL ' + msg + (extra ? '  → ' + extra : '')); }
}

async function open(skin, width, { height = 900, dpr = 1, reduced = false } = {}) {
  const p = await newPage(9338);
  const requests = [];
  p.on(m => { if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url); });
  p.requests = requests;
  await p.viewport(width, height, dpr, width < 700);
  await p.media([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]);
  await p.goto(`${BASE}${skin}/`, { wait: 500 });
  return p;
}
async function press(p, key, code, vk, modifiers = 0) {
  await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers });
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
}
const vis = `(el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]')`;
async function clickVisible(p, sel) {
  return p.eval(`(()=>{const vis=${vis}; const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(vis); if(!e) return 'NOT VISIBLE: '+${JSON.stringify(sel)}; e.click(); return 'ok'})()`);
}
async function setVal(p, sel, value) {
  return p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return 'NOT FOUND'; e.focus(); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event('input',{bubbles:true})); return 'ok'})()`);
}

for (const skin of SKINS) {
  console.log(`\n==================== ${skin} ====================`);

  /* ---------- 1. layout: no horizontal overflow, at six widths */
  console.log('\n[1] layout / overflow');
  for (const w of [320, 360, 390, 768, 1024, 1440]) {
    const p = await open(skin, w, { reduced: true });
    const r = await p.eval(`(()=>{
      const iw = window.innerWidth, doc = document.documentElement;
      const bad = [...document.querySelectorAll('body *')].filter(el => {
        const r = el.getBoundingClientRect();
        if (!(r.width > 0 && r.height > 0)) return false;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.position === 'fixed') return false;
        if (el.closest('.layer, .menu, template, .skip, .sr, [hidden], .hero__blob')) return false;
        return r.right > iw + 1 || r.left < -1;
      }).slice(0, 6).map(el => el.tagName.toLowerCase() + '.' + String(el.className).split(' ').join('.') + ' [' + Math.round(el.getBoundingClientRect().left) + ',' + Math.round(el.getBoundingClientRect().right) + ']');
      return { iw, sw: doc.scrollWidth, bw: document.body.scrollWidth, bad };
    })()`);
    t(r.sw <= r.iw && r.bad.length === 0, `no horizontal overflow @${w}px (scrollWidth ${r.sw}/${r.iw})`, r.bad.join(' | '));
    if (w === 390 || w === 1440) {
      const logs = p.logs.filter(l => !/favicon|PostHog\.js\] Events are being dropped/i.test(l.text));
      t(logs.length === 0, `no console error / failed request @${w}px`, JSON.stringify(logs.slice(0, 3)));
    }
    await p.close();
  }

  /* ---------- 2. static checks */
  console.log('\n[2] static checks');
  {
    const p = await open(skin, 390, { reduced: true });
    await p.eval(`document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })))`);
    await sleep(300);
    const r = await p.eval(`(()=>{
      const ids = new Set([...document.querySelectorAll('[id]')].map(e => e.id));
      const dupIds = [...document.querySelectorAll('[id]')].map(e => e.id).filter((x, i, a) => a.indexOf(x) !== i);
      const missing = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !ids.has(h.slice(1)));
      const imgs = [...document.images].map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.hasAttribute('alt') }));
      const ext = [...document.querySelectorAll('a[href^="http"]')].filter(a => !a.href.includes(${JSON.stringify(HOST)})).map(a => ({ href: a.href, rel: a.rel, target: a.target }));
      const noRel = ext.filter(a => a.target === '_blank' && !/noopener/.test(a.rel));
      const labelled = [...document.querySelectorAll('input, select, textarea')].filter(i => i.type !== 'hidden').filter(i => !(i.labels && i.labels.length) && !i.getAttribute('aria-label')).map(i => i.name || i.id);
      const btnNoName = [...document.querySelectorAll('button, a[href]')].filter(b => !(b.textContent.trim() || b.getAttribute('aria-label') || b.querySelector('img[alt]'))).map(b => b.className || b.tagName);
      return {
        lang: document.documentElement.lang, title: document.title, robots: document.querySelector('meta[name=robots]')?.content,
        h1: document.querySelectorAll('h1').length, dupIds, missing, brokenImgs: imgs.filter(i => !i.ok || !i.alt).map(i => i.src),
        noRel, labelled, btnNoName,
        fonts: ['Plus Jakarta Sans','Manrope','Inter Tight'].map(f => f + ':' + document.fonts.check('16px "' + f + '"')),
        templates: document.querySelectorAll('template[id^=svc-]').length,
      };
    })()`);
    t(r.lang === 'fr', 'html lang="fr"');
    if (skin === 'prot2') {   // the live site: real title, indexable
      t(!/^\[PROTOTYPE\]/.test(r.title), 'live title has no [PROTOTYPE] tag', r.title);
      t(!/noindex/.test(r.robots || ''), 'live page is indexable', r.robots);
      t(r.title === 'EPHPHATHA · Mentorat linguistique à Kinshasa', 'live title', r.title);
    } else {
      t(/^\[PROTOTYPE\]/.test(r.title), 'title starts with [PROTOTYPE]', r.title);
      t(/noindex/.test(r.robots || ''), 'meta robots noindex', r.robots);
    }
    t(r.h1 === 1, 'exactly one <h1>', String(r.h1));
    t(r.dupIds.length === 0, 'no duplicate ids', r.dupIds.join(','));
    t(r.missing.length === 0, 'every #anchor has a target', r.missing.join(','));
    t(r.brokenImgs.length === 0, 'all images load and have alt', r.brokenImgs.join(','));
    t(r.noRel.length === 0, 'target=_blank links have rel=noopener', JSON.stringify(r.noRel));
    t(r.labelled.length === 0, 'every form control has a label', r.labelled.join(','));
    t(r.btnNoName.length === 0, 'every button/link has an accessible name', r.btnNoName.join(' | '));
    t(r.templates === 6, '6 service templates', String(r.templates));
    console.log('  fonts:', r.fonts.join(' '), '| external links:', 'see below');
    const POSTHOG = /(^|\.)posthog\.com$/i;   // analytics is the only allowed external host
    const nonLocal = p.requests.filter(u => new URL(u, BASE).host !== HOST && !u.startsWith('data:') && !u.startsWith('about:') && !POSTHOG.test(new URL(u, BASE).hostname));
    t(nonLocal.length === 0, 'no request leaves localhost except *.posthog.com (no other external resource)', nonLocal.slice(0, 3).join(' '));
    await p.close();
  }

  /* ---------- 3. interactions on a phone */
  console.log('\n[3] interactions @390');
  {
    const p = await open(skin, 390, { reduced: true });
    const S = sel => p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); return e ? { cls: e.className, text: e.textContent.trim().slice(0, 200), expanded: e.getAttribute('aria-expanded'), pressed: e.getAttribute('aria-pressed'), hidden: e.hidden, h: Math.round(e.getBoundingClientRect().height) } : null })()`);

    // --- menu
    console.log(' menu');
    await clickVisible(p, '.hdr [data-menu-toggle]'); await sleep(450);
    let m = await p.eval(`({ open: document.querySelector('#menu').classList.contains('is-open'), locked: document.documentElement.classList.contains('is-locked'), inMenu: !!document.activeElement.closest('#menu'), exp: document.querySelector('.hdr [data-menu-toggle]').getAttribute('aria-expanded') })`);
    t(m.open && m.locked, 'menu opens and page scroll is locked');
    t(m.inMenu, 'focus moves into the menu');
    t(m.exp === 'true', 'toggle aria-expanded=true');
    await press(p, 'Escape', 'Escape', 27); await sleep(450);
    m = await p.eval(`({ open: document.querySelector('#menu').classList.contains('is-open'), locked: document.documentElement.classList.contains('is-locked'), onToggle: document.activeElement === document.querySelector('.hdr [data-menu-toggle]') })`);
    t(!m.open && !m.locked, 'Esc closes the menu and unlocks scroll');
    t(m.onToggle, 'focus returns to the menu button');
    await clickVisible(p, '.hdr [data-menu-toggle]'); await sleep(450);
    await p.eval(`document.querySelector('#menu a[href="#faq"]').click()`); await sleep(1300);
    m = await p.eval(`({ open: document.querySelector('#menu').classList.contains('is-open'), y: Math.round(window.scrollY), top: Math.round(document.querySelector('#faq').getBoundingClientRect().top) })`);
    t(!m.open, 'menu link closes the menu');
    t(m.y > 300 && m.top < 260 && m.top > -60, 'menu link scrolls to the FAQ section', JSON.stringify(m));
    await p.eval('window.scrollTo(0,0)'); await sleep(300);

    // --- service sheet
    console.log(' service sheet');
    await clickVisible(p, '[data-service-open="mentorship"]'); await sleep(500);
    let s = await p.eval(`({ open: document.querySelector('#service-sheet').classList.contains('is-open'), title: document.querySelector('#service-sheet .sheet__title')?.textContent, price: /450/.test(document.querySelector('#service-sheet .price')?.textContent || ''), inSheet: !!document.activeElement.closest('#service-sheet'), imgOk: [...document.querySelectorAll('#service-sheet img')].every(i => i.complete && i.naturalWidth > 0) })`);
    t(s.open && s.title === 'Mentorship & Coaching', 'mentorship sheet opens with its title', JSON.stringify(s));
    t(s.price, 'mentorship price block shows 450 $');
    t(s.inSheet, 'focus is inside the sheet');
    await press(p, 'Escape', 'Escape', 27); await sleep(500);
    s = await p.eval(`({ open: document.querySelector('#service-sheet').classList.contains('is-open'), onOpener: document.activeElement?.getAttribute('data-service-open') })`);
    t(!s.open && s.onOpener === 'mentorship', 'Esc closes the sheet and focus returns to the card', JSON.stringify(s));

    // a "soon" service: notify flow
    if (skin === 'prot2') await clickVisible(p, '[data-toggle-list]');
    await sleep(200);
    await p.eval(`(()=>{const e=document.querySelector('[data-service-open="club"]'); e.scrollIntoView({block:'center'}); e.click()})()`); await sleep(500);
    s = await p.eval(`({ soon: !!document.querySelector('#service-sheet .svc-detail__soon'), btn: document.querySelector('#service-sheet [data-open="trial"] span')?.textContent })`);
    t(s.soon && /informé/.test(s.btn || ''), 'soon service shows the notify action', JSON.stringify(s));
    await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); await sleep(600);
    let f = await p.eval(`({ trial: document.querySelector('#trial').classList.contains('is-open'), sheetClosed: !document.querySelector('#service-sheet').classList.contains('is-open'), mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), step1: document.querySelector('[data-step="1"]').hidden, step2: document.querySelector('[data-step="2"]').hidden, prog: document.querySelector('[data-progress]').hidden, title: document.querySelector('#trial-title').textContent })`);
    t(f.trial && f.sheetClosed && f.mode === 'notify' && f.step1 && !f.step2 && f.prog, 'notify dialog: single step, no progress bar', JSON.stringify(f));
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(200);
    f = await p.eval(`({ errs: [...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).map(e => e.dataset.err), active: document.activeElement.name })`);
    t(f.errs.includes('name') && f.errs.includes('phone'), 'empty notify form shows name + phone errors', JSON.stringify(f));
    await setVal(p, '#trial-name', 'Marie K'); await setVal(p, '#trial-phone', '0812345678'); await sleep(100);
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(300);
    const busy = await p.eval(`document.querySelector('[data-form=trial] [data-submit]').disabled`);
    await sleep(900);
    f = await p.eval(`({ success: !document.querySelector('#trial [data-success]').hidden, rows: [...document.querySelectorAll('#trial [data-summary] dt')].map(d => d.textContent), wa: document.querySelector('#trial [data-wa]').href })`);
    t(f.success, 'notify form shows the success state (simulated)', JSON.stringify(f));
    t(f.rows.includes('Sujet') && f.rows.includes('Nom'), 'success summary lists subject and name', f.rows.join(','));
    t(/Programme : /.test(decodeURIComponent(f.wa)), 'notify subject reads "Programme : …" in the WhatsApp text', decodeURIComponent(f.wa).slice(0, 120));
    t(/^https:\/\/wa\.me\/243823960150\?text=/.test(f.wa) && decodeURIComponent(f.wa).includes('Marie K'), 'WhatsApp link is prefilled', decodeURIComponent(f.wa).slice(0, 140));
    await press(p, 'Escape', 'Escape', 27); await sleep(450);

    // --- trial dialog (2 steps)
    console.log(' trial dialog');
    await p.eval(`window.scrollTo(0,0)`); await sleep(200);
    if (skin === 'prot1') await clickVisible(p, '.hero__cta [data-open="trial"]');
    else { await clickVisible(p, '[data-service-open="mentorship"]'); await sleep(500); await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); }
    await sleep(600);
    f = await p.eval(`({ open: document.querySelector('#trial').classList.contains('is-open'), mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), label: document.querySelector('[data-progress-label]').textContent, step1: !document.querySelector('[data-step="1"]').hidden, ctx: document.querySelector('#trial [data-context]').hidden ? '' : document.querySelector('#trial [data-context]').textContent })`);
    t(f.open && f.mode === 'trial' && f.step1 && f.label === 'Étape 1 sur 2', 'trial dialog opens on step 1/2', JSON.stringify(f));
    await p.eval(`document.querySelector('[data-next]').click()`); await sleep(200);
    f = await p.eval(`({ errs: [...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).map(e => e.dataset.err), still1: !document.querySelector('[data-step="1"]').hidden })`);
    t(f.still1 && f.errs.includes('langs') && f.errs.includes('goal'), 'step 1 blocks until language + goal are chosen', JSON.stringify(f));
    await p.eval(`document.querySelector('input[name=langs][value="Français"]').click(); document.querySelector('input[name=goal][value="Professionnel"]').click()`); await sleep(100);
    f = await p.eval(`({ errs: [...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).length })`);
    t(f.errs === 0, 'errors disappear once the choices are made');
    await p.eval(`document.querySelector('[data-next]').click()`); await sleep(250);
    f = await p.eval(`({ s2: !document.querySelector('[data-step="2"]').hidden, label: document.querySelector('[data-progress-label]').textContent, bar: getComputedStyle(document.querySelector('[data-progress-bar]')).width })`);
    t(f.s2 && f.label === 'Étape 2 sur 2', 'moves to step 2/2', JSON.stringify(f));
    await setVal(p, '#trial-name', 'A'); await setVal(p, '#trial-phone', '12'); await setVal(p, '#trial-email', 'pas-un-email');
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(200);
    f = await p.eval(`({ errs: [...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).map(e => e.dataset.err + ':' + e.textContent.slice(0, 30)) })`);
    t(f.errs.length === 3, 'invalid name / phone / e-mail are each rejected', JSON.stringify(f.errs));
    await setVal(p, '#trial-name', 'Jean Test'); await setVal(p, '#trial-phone', '+243 823 960 150'); await setVal(p, '#trial-email', 'jean@example.com');
    await p.eval(`document.querySelector('input[name=slots][value="Matin"]').click()`);
    await p.eval(`document.querySelector('[data-form=trial] [data-submit]').click()`); await sleep(1300);
    f = await p.eval(`({ success: !document.querySelector('#trial [data-success]').hidden, rows: [...document.querySelectorAll('#trial [data-summary] dd')].map(d => d.textContent), first: document.querySelector('#trial [data-first-name]').textContent, wa: decodeURIComponent(document.querySelector('#trial [data-wa]').href) })`);
    t(f.success && f.rows.includes('Français') && f.rows.includes('Professionnel') && f.rows.includes('Jean Test'), 'full trial form → success summary', JSON.stringify(f.rows));
    t(f.first === 'Jean', 'success greets the first name', f.first);
    t(f.wa.includes('Français') && f.wa.includes('Jean Test'), 'WhatsApp text carries the answers');
    // focus trap
    await p.eval(`document.querySelector('#trial [data-reset]').click()`); await sleep(200);
    let escaped = 0;
    for (let i = 0; i < 14; i++) { await press(p, 'Tab', 'Tab', 9); const inside = await p.eval(`!!document.activeElement.closest('#trial')`); if (!inside) escaped++; }
    t(escaped === 0, 'Tab never leaves the open dialog (focus trap)', `${escaped} escapes`);
    await press(p, 'Escape', 'Escape', 27); await sleep(450);
    t(await p.eval(`!document.querySelector('#trial').classList.contains('is-open') && !document.documentElement.classList.contains('is-locked')`), 'Esc closes the dialog and unlocks scroll');

    // --- FAQ
    console.log(' FAQ');
    await p.eval(`(()=>{const b=document.querySelector('[data-acc-btn]#faq-q0'); b.scrollIntoView({block:'center'}); b.click()})()`); await sleep(600);
    let a = await p.eval(`({ exp: document.querySelector('#faq-q0').getAttribute('aria-expanded'), h: Math.round(document.querySelector('#faq-a0').getBoundingClientRect().height), vis: getComputedStyle(document.querySelector('#faq-a0 .acc__inner')).visibility, txt: /450/.test(document.querySelector('#faq-a0').textContent) })`);
    t(a.exp === 'true' && a.h > 20 && a.vis === 'visible' && a.txt, 'FAQ item expands', JSON.stringify(a));
    await p.eval(`document.querySelector('#faq-q1').click()`); await sleep(600);
    a = await p.eval(`({ e0: document.querySelector('#faq-q0').getAttribute('aria-expanded'), e1: document.querySelector('#faq-q1').getAttribute('aria-expanded') })`);
    t(a.e1 === 'true', 'second FAQ item opens', JSON.stringify(a));
    await p.eval(`document.querySelector('#faq-q1').click()`); await sleep(500);
    a = await p.eval(`({ e1: document.querySelector('#faq-q1').getAttribute('aria-expanded'), vis: getComputedStyle(document.querySelector('#faq-a1 .acc__inner')).visibility })`);
    t(a.e1 === 'false' && a.vis === 'hidden', 'FAQ item collapses (hidden from tab order)', JSON.stringify(a));

    // --- language chips
    console.log(' language chips');
    const chipSel = skin === 'prot1' ? '.pill' : '.lchip';
    await p.eval(`(()=>{const b=document.querySelector('[data-lang="Français"]'); b.scrollIntoView({block:'center'}); b.click()})()`); await sleep(300);
    let l = await p.eval(`({ pressed: document.querySelector('[data-lang="Français"]').getAttribute('aria-pressed'), has: document.querySelector('#lang-info').classList.contains('has-pick'), title: document.querySelector('[data-info-title]').textContent, act: document.querySelector('[data-info-action-label]').textContent })`);
    t(l.pressed === 'true' && l.has && /Français/.test(l.title), 'picking a language shows its info panel', JSON.stringify(l));
    await p.eval(`document.querySelector('[data-lang="Lingala"]').click()`); await sleep(250);
    l = await p.eval(`({ pressed: document.querySelector('[data-lang="Lingala"]').getAttribute('aria-pressed'), line: document.querySelector('[data-info-line]').textContent, act: document.querySelector('[data-info-action-label]').textContent, fr: document.querySelector('[data-lang="Français"]').getAttribute('aria-pressed') })`);
    t(l.pressed === 'true' && /Bientôt/.test(l.line) && /informé/.test(l.act), 'a "soon" language offers to be notified', JSON.stringify(l));
    await p.eval(`document.querySelector('[data-lang="Anglais"]').click()`); await sleep(200);
    const picked = await p.eval(`window.EPH.state.langs.join(',')`);
    t(/Anglais/.test(picked), 'language pick is stored for the forms', picked);
    if (skin === 'prot1') {
      // info action opens trial dialog pre-filled
      await p.eval(`document.querySelector('[data-info-action]').click()`); await sleep(600);
      const pre = await p.eval(`({ open: document.querySelector('#trial').classList.contains('is-open'), checked: [...document.querySelectorAll('#trial input[name=langs]:checked')].map(i => i.value) })`);
      t(pre.open && pre.checked.includes('Anglais'), 'info action opens the dialog with the language preselected', JSON.stringify(pre));
      await press(p, 'Escape', 'Escape', 27); await sleep(400);
    }

    // --- prot2 only: services toggle + CTA card (the prot1 call to action: "Réserver maintenant" opens the trial dialog)
    if (skin === 'prot2') {
      console.log(' prot2: services toggle + CTA card');
      await p.eval(`window.scrollTo(0,0)`); await sleep(200);
      const cards = () => p.eval(`[...document.querySelectorAll('.card')].filter(c => c.getClientRects().length > 0).length`);
      t(await cards() === 6, 'toggle already expanded earlier → 6 cards visible');
      await p.eval(`document.querySelector('[data-toggle-list]').click()`); await sleep(150);
      let c = await p.eval(`({ n: [...document.querySelectorAll('.card')].filter(c => c.getClientRects().length > 0).length, label: document.querySelector('[data-toggle-list] [data-label]').textContent, exp: document.querySelector('[data-toggle-list]').getAttribute('aria-expanded') })`);
      t(c.n === 3 && c.exp === 'false' && /6 services/.test(c.label), 'toggle collapses to 3 cards and restores its label', JSON.stringify(c));
      await p.eval(`document.querySelector('[data-toggle-list]').click()`); await sleep(150);
      c = await p.eval(`({ n: [...document.querySelectorAll('.card')].filter(c => c.getClientRects().length > 0).length, label: document.querySelector('[data-toggle-list] [data-label]').textContent })`);
      t(c.n === 6 && /Réduire/.test(c.label), 'toggle expands to 6 cards', JSON.stringify(c));
      await p.eval(`document.querySelector('[data-toggle-list]').click()`);

      await p.eval(`document.querySelector('.hero__copy .pill-cta').click()`); await sleep(1200);
      c = await p.eval(`({ y: Math.round(document.querySelector('#rappel').getBoundingClientRect().top), active: document.activeElement.closest('#rappel') ? document.activeElement.textContent.trim().slice(0, 40) : document.activeElement.id })`);
      t(/Réserver maintenant/.test(c.active), 'hero CTA scrolls to the card and focuses the “Réserver maintenant” button', JSON.stringify(c));
      const mirror = await p.eval(`document.querySelector('[data-langs-mirror]').textContent`);
      t(/Français/.test(mirror), 'chosen languages are mirrored on the card', mirror);
      t(await p.eval(`!document.querySelector('#rappel form')`), 'the card holds no inline form: the trial dialog does it');
      await p.eval(`document.querySelector('#rappel [data-open="trial"]').click()`); await sleep(700);
      c = await p.eval(`({ open: document.querySelector('#trial').classList.contains('is-open'), mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), pre: [...document.querySelectorAll('#trial input[name=langs]:checked')].map(i => i.value).join() })`);
      t(c.open && c.mode === 'trial' && /Français/.test(c.pre), '“Réserver maintenant” opens the trial dialog with the picked languages', JSON.stringify(c));
      await press(p, 'Escape', 'Escape', 27); await sleep(450);

      // --- a language that is not open yet opens the single-step notify dialog, not the trial form
      console.log(' prot2: notify / quote dialogs, CTA card');
      const shown = `(s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }`;
      await p.eval(`(()=>{const b=document.querySelector('[data-lang="Lingala"]'); b.scrollIntoView({block:'center'}); b.click()})()`); await sleep(250);
      await p.eval(`document.querySelector('[data-info-action]').click()`); await sleep(700);
      c = await p.eval(`(()=>{ const shown = ${shown}; return { open: document.querySelector('#trial').classList.contains('is-open'), mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), step1: shown('#trial [data-step="1"]'), step2: shown('#trial [data-step="2"]'), progress: shown('#trial [data-progress]'), email: shown('#trial-email'), ctx: document.querySelector('#trial [data-context]').textContent }; })()`);
      t(c.open && c.mode === 'notify' && !c.step1 && c.step2 && !c.progress && c.ctx === 'Langue : Lingala', '“soon” language → notify dialog (one step, subject = the language)', JSON.stringify(c));
      await press(p, 'Escape', 'Escape', 27); await sleep(450);
      await p.eval(`document.querySelector('[data-lang="Français"]').click()`); await sleep(200);
      c = await p.eval(`({ go: document.querySelector('[data-info-action]').getAttribute('data-scroll-focus'), open: document.querySelector('[data-info-action]').getAttribute('data-open') })`);
      t(c.go === '#rappel' && c.open === null, 'an open language sends the info link back to the inline form', JSON.stringify(c));

      // --- "Formations externes": proposal request, not the individual trial questions
      await p.eval(`window.scrollTo(0,0)`); await sleep(200);
      await clickVisible(p, '[data-service-open="externe"]'); await sleep(600);
      await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); await sleep(700);
      c = await p.eval(`(()=>{ const shown = ${shown}; return { mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), step1: shown('#trial [data-step="1"]'), step2: shown('#trial [data-step="2"]'), title: document.querySelector('#trial-title').textContent, email: shown('#trial-email'), slots: shown('#trial input[name=slots]') || shown('#trial .chips'), prev: shown('#trial [data-prev]'), submit: document.querySelector('#trial [data-submit] [data-label]').textContent, ctx: document.querySelector('#trial [data-context]').textContent }; })()`);
      t(c.mode === 'quote' && !c.step1 && c.step2 && c.title === 'Demandez une proposition' && c.email && !c.prev && c.submit === 'Demander une proposition' && /Formations externes/.test(c.ctx), '“Demander une proposition” opens a one-step proposal form', JSON.stringify(c));
      await p.eval(`document.querySelector('#trial [data-submit]').click()`); await sleep(200);
      c = await p.eval(`[...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).map(e => e.dataset.err)`);
      t(c.includes('name') && c.includes('phone') && !c.includes('langs') && !c.includes('goal'), 'proposal form asks for name + phone only', JSON.stringify(c));
      await setVal(p, '#trial-name', 'Ecole Test'); await setVal(p, '#trial-phone', '+243 823 960 150');
      await p.eval(`document.querySelector('#trial [data-submit]').click()`); await sleep(1300);
      c = await p.eval(`({ ok: !document.querySelector('#trial [data-success]').hidden, dt: [...document.querySelectorAll('#trial [data-summary] dt')].map(d => d.textContent).join(), wa: decodeURIComponent(document.querySelector('#trial [data-wa]').href.split('?text=')[1]).split('\\n')[0] })`);
      t(c.ok && c.dt === 'Intérêt,Nom,Téléphone' && /proposition de formation/.test(c.wa), 'proposal request → summary without trial answers, matching WhatsApp text', JSON.stringify(c));
      await press(p, 'Escape', 'Escape', 27); await sleep(450);

      // --- the CTA card still opens the trial dialog after the other dialogs were used, languages kept
      await p.eval(`window.scrollTo(0,0)`); await sleep(200);
      await clickVisible(p, '#rappel [data-open="trial"]'); await sleep(700);
      c = await p.eval(`({ open: document.querySelector('#trial').classList.contains('is-open'), mode: document.querySelector('[data-form=trial]').getAttribute('data-mode'), pre: [...document.querySelectorAll('#trial input[name=langs]:checked')].map(i => i.value).join(), mirror: document.querySelector('[data-langs-mirror]').textContent })`);
      t(c.open && c.mode === 'trial' && /Anglais/.test(c.pre) && /Anglais/.test(c.mirror), '“Réserver maintenant” still opens the trial dialog with the chosen languages', JSON.stringify(c));
      await press(p, 'Escape', 'Escape', 27); await sleep(450);
    }
    t(p.logs.filter(l => !/favicon|PostHog\.js\] Events are being dropped/i.test(l.text)).length === 0, 'no console error during all interactions', JSON.stringify(p.logs.slice(0, 3)));
    await p.close();
  }

  /* ---------- 4. desktop behaviour */
  console.log('\n[4] desktop @1440');
  {
    const p = await open(skin, 1440, { reduced: true });
    const d = await p.eval(`(()=>{const v = (s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      return { nav: v('.nav'), menuBtn: v('.hdr .menu-btn'), cta: v('.hdr__cta'), toggle: v('[data-toggle-list]'), cards: [...document.querySelectorAll('.card, .svc')].filter(c => c.getClientRects().length > 0).length, h1: Math.round(parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)) };})()`);
    t(d.nav && !d.menuBtn && d.cta, 'desktop header: nav + CTA visible, burger hidden', JSON.stringify(d));
    t(!d.toggle, 'no "show all" toggle on desktop');
    t(d.cards === 6, 'all 6 service cards visible', String(d.cards));
    // scrollspy
    await p.eval(`document.querySelector('#faq').scrollIntoView({block:'center'})`); await sleep(700);
    const spy = await p.eval(`[...document.querySelectorAll('[data-spy][aria-current="true"]')].map(a => a.textContent.trim())`);
    t(spy.length === 1 && /Questions|FAQ/i.test(spy[0]), 'scrollspy highlights the current section', JSON.stringify(spy));
    // a sheet as a centred modal
    await p.eval(`document.querySelector('[data-service-open="mentorship"]').click()`); await sleep(600);
    const mod = await p.eval(`(()=>{const r = document.querySelector('#service-sheet .sheet').getBoundingClientRect(); const L = document.querySelector('#service-sheet').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), layerCx: Math.round(L.left + L.width / 2), cy: Math.round(r.top + r.height / 2), layerCy: Math.round(L.top + L.height / 2), w: Math.round(r.width), bottomGap: Math.round(L.bottom - r.bottom) } })()`);
    t(Math.abs(mod.cx - mod.layerCx) < 3 && Math.abs(mod.cy - mod.layerCy) < 3 && mod.w <= 700 && mod.bottomGap > 10, 'service sheet is a centred modal on desktop', JSON.stringify(mod));
    await press(p, 'Escape', 'Escape', 27);
    await p.close();
  }

  /* ---------- 5. reveal + no-JS safety */
  console.log('\n[5] reveal animations');
  {
    const p = await open(skin, 390, { reduced: false });
    const total = await p.eval(`document.querySelectorAll('[data-reveal]').length`);
    const h = await p.eval(`document.documentElement.scrollHeight`);
    const armed = await p.eval(`document.documentElement.classList.contains('js-reveal')`);
    t(armed, 'reveal is armed when motion is allowed (js-reveal on <html>)');
    await sleep(3600);
    const below = await p.eval(`[...document.querySelectorAll('[data-reveal]')].filter(e => !e.classList.contains('is-in')).length`);
    t(below > 0, 'blocks further down are not force-revealed while the visitor is still reading the top', `${below} still waiting`);
    for (let y = 0; y < h; y += 350) { await p.eval(`window.scrollTo({ top: ${y}, behavior: 'instant' })`); await sleep(120); }
    await sleep(900);
    const left = await p.eval(`[...document.querySelectorAll('[data-reveal]')].filter(e => e.getClientRects().length && !e.classList.contains('is-in')).length`);
    t(left === 0, `every [data-reveal] block (${total}) is revealed after scrolling`, `${left} still hidden`);
    await p.close();
    const q = await newPage(9338);
    await q.send('Emulation.setScriptExecutionDisabled', { value: true });
    await q.viewport(390, 900, 1, true);
    await q.goto(`${BASE}${skin}/`, { wait: 400 });
    const vis2 = await q.eval(`(()=>{ const o = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).opacity : 'x'; }; return { h1: o('h1'), svc: document.querySelectorAll('.svc, .card').length, hiddenCards: [...document.querySelectorAll('.card')].filter(c => c.getClientRects().length === 0).length, faq: getComputedStyle(document.querySelector('#faq-a0 .acc__inner')).visibility }; })()`);
    t(vis2.h1 === '1' && vis2.faq === 'visible' && vis2.hiddenCards === 0, 'without JavaScript the content stays visible and readable', JSON.stringify(vis2));
    await q.close();
  }

  /* ---------- 6. language switch FR | EN | PT (prot2 only). Chrome runs with --lang=fr-FR, so every section above ran in French. */
  if (skin === 'prot2') {
    console.log('\n[6] language switch FR | EN | PT');
    const textsOf = `(()=>{ const out = []; const k = s => s.replace(/\\s+/g, ' ').trim();
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const e = n.parentElement; if (!e || e.closest('[data-eph-skip], script, style, template')) continue; const s = k(n.nodeValue); if (s) out.push(s); }
      document.querySelectorAll('[placeholder],[aria-label],[alt],[title]').forEach(e => { if (e.closest('[data-eph-skip]')) return; for (const a of ['placeholder', 'aria-label', 'alt', 'title']) if (e.getAttribute(a)) out.push(k(e.getAttribute(a))); });
      out.push(document.title); return out; })()`;
    // displayed texts that still are the French of an entry whose translation differs
    const leftover = (p, lang) => p.eval(`(()=>{ const D = window.EPH_DICTIONARY[${JSON.stringify(lang)}];
      const k = s => s.replace(/&nbsp;/g, ' ').replace(/\\s+/g, ' ').replace(/[\\u2019\\u2018]/g, "'").trim();
      return [...new Set(${textsOf}.map(k).map(x => x.replace(/^\\[PROTOTYPE\\] /, '')).filter(x => D[x] !== undefined && D[x] !== x))].map(x => x.slice(0, 70)); })()`);
    const wait = ms => sleep(ms);
    const LS = 'eph-lang';

    // --- default language, switch present, reversibility
    let p = await open(skin, 1280, { reduced: true });
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    let r = await p.eval(`({ lang: document.documentElement.lang, switches: document.querySelectorAll('.lang, [data-set-lang]').length })`);
    t(r.lang === 'fr' && r.switches === 0, 'Chrome in French → page in French, and no language buttons on the page', JSON.stringify(r));
    t(!(await p.eval(`!!document.querySelector('.lang')`)), 'language follows the device only (nothing to tap)');
    const frBefore = await p.eval(textsOf);
    await p.eval(`EphI18n.set('en')`); await wait(200);
    r = await p.eval(`({ lang: document.documentElement.lang, title: document.title, h1: document.querySelector('h1').textContent, cta: document.querySelector('.hdr__cta').textContent.trim(), pressed: [...document.querySelectorAll('[data-set-lang][aria-pressed="true"]')].map(b => b.dataset.setLang).join(), saved: sessionStorage.getItem('${LS}'), nav: [...document.querySelectorAll('.nav a')].map(a => a.textContent).join('|'), desc: document.querySelector('meta[name=description]').content.slice(0, 40) })`);
    t(r.lang === 'en', 'English applied (device language en)', JSON.stringify(r));
    t(r.title === 'EPHPHATHA · Language mentoring in Kinshasa', 'title translated', r.title);
    t(r.h1 === 'Learn like a child, express yourself like an adult.', 'hero title (inline markup) translated as one sentence', r.h1);
    t(r.cta === 'Free trial' && r.nav === 'Services|About us|Questions|Languages', 'header texts in English', r.nav);
    t(r.saved === 'en', 'choice kept for the tab (sessionStorage), not forever', r.saved);
    t(/^Language mentoring and training/.test(r.desc), 'meta description translated', r.desc);
    t((await leftover(p, 'en')).length === 0, 'EN: no displayed text left in French', JSON.stringify(await leftover(p, 'en')));
    await p.eval(`EphI18n.set('pt')`); await wait(200);
    r = await p.eval(`({ lang: document.documentElement.lang, h1: document.querySelector('h1').textContent, approach: document.querySelector('#approche-title').textContent })`);
    t(r.lang === 'pt' && r.h1 === 'Aprenda como uma criança, exprima-se como um adulto.', 'Portuguese applied (device language pt)', r.h1);
    t(r.approach === 'Ephphatha significa “abre-te”.', 'approach title (inline markup) in Portuguese', r.approach);
    t((await leftover(p, 'pt')).length === 0, 'PT: no displayed text left in French', JSON.stringify(await leftover(p, 'pt')));
    await p.eval(`EphI18n.set('fr')`); await wait(200);
    const frAfter = await p.eval(textsOf);
    const diff = frBefore.filter((x, i) => x !== frAfter[i]);
    t(frBefore.length === frAfter.length && diff.length === 0, 'FR → EN → PT → FR gives back the exact French page', diff.slice(0, 3).join(' | '));
    t(p.logs.filter(l => !/favicon|PostHog\.js\] Events are being dropped/i.test(l.text)).length === 0, 'no console error while switching', JSON.stringify(p.logs.slice(0, 3)));
    await p.close();

    // --- persistence, ?lang=, browser language
    p = await open(skin, 1280, { reduced: true });
    await p.goto(`${BASE}${skin}/?lang=pt`, { wait: 500 });
    r = await p.eval(`({ lang: document.documentElement.lang, saved: sessionStorage.getItem('${LS}') })`);
    t(r.lang === 'pt' && r.saved === 'pt', '?lang=pt opens the page in Portuguese and remembers it', JSON.stringify(r));
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    t(await p.eval(`document.documentElement.lang`) === 'pt', 'the choice made in this tab is used when the page is reopened in it');
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.send('Emulation.setUserAgentOverride', { userAgent: await p.eval('navigator.userAgent'), acceptLanguage: 'en-GB' });
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    r = await p.eval(`({ lang: document.documentElement.lang, nav: navigator.languages.join() })`);
    t(r.lang === 'en', 'first visit follows the browser language (en-GB → English)', JSON.stringify(r));
    await p.send('Emulation.setUserAgentOverride', { userAgent: await p.eval('navigator.userAgent'), acceptLanguage: 'ja-JP' });
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    t(await p.eval(`document.documentElement.lang`) === 'en', 'a phone in none of the three languages gets English');
    await p.send('Emulation.setUserAgentOverride', { userAgent: await p.eval('navigator.userAgent'), acceptLanguage: 'fr-CA,en;q=0.8' });
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    t(await p.eval(`document.documentElement.lang`) === 'fr', 'a phone in French opens the page in French (fr-CA)');
    await p.send('Emulation.setUserAgentOverride', { userAgent: await p.eval('navigator.userAgent'), acceptLanguage: 'ja-JP,pt-BR;q=0.8' });
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    t(await p.eval(`document.documentElement.lang`) === 'pt', 'unsupported first language, Portuguese second → Portuguese');
    await p.eval(`localStorage.setItem('${LS}', 'pt')`);
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.send('Emulation.setUserAgentOverride', { userAgent: await p.eval('navigator.userAgent'), acceptLanguage: 'en-US' });
    await p.goto(`${BASE}${skin}/`, { wait: 500 });
    t(await p.eval(`document.documentElement.lang`) === 'en', 'an old saved choice (localStorage of the previous version) no longer overrides the phone language');
    await p.eval(`localStorage.removeItem('${LS}')`);
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.close();

    // --- dynamic texts: language panel, sheet, dialog, validation, success, WhatsApp link, switching while a dialog is open
    p = await open(skin, 1280, { reduced: true });
    await p.goto(`${BASE}${skin}/?lang=en`, { wait: 500 });
    await p.eval(`(()=>{ const b = document.querySelector('[data-lang="Anglais"]'); b.scrollIntoView({ block: 'center' }); b.click(); })()`); await wait(250);
    r = await p.eval(`({ title: document.querySelector('[data-info-title]').textContent, line: document.querySelector('[data-info-line]').textContent, act: document.querySelector('[data-info-action-label]').textContent, mirror: document.querySelector('[data-langs-mirror]').textContent })`);
    t(r.title === 'English' && r.act === 'Book a trial in English', 'language panel: name shown once, action label translated', JSON.stringify(r));
    t(r.mirror === 'English', 'form mirrors the chosen language in English', r.mirror);
    await p.eval(`document.querySelector('[data-lang="Lingala"]').click()`); await wait(200);
    r = await p.eval(`({ line: document.querySelector('[data-info-line]').textContent, act: document.querySelector('[data-info-action-label]').textContent })`);
    t(r.line === 'The language of Kinshasa. Coming soon: leave us your contact details to be told when it opens.' && r.act === 'Notify me of the launch', 'a "soon" language panel is translated (composed sentence)', JSON.stringify(r));
    await p.eval(`document.querySelector('[data-lang="Portugais"]').click()`); await wait(150);
    await p.eval(`(()=>{ const e = document.querySelector('[data-service-open="mentorship"]'); e.scrollIntoView({ block: 'center' }); e.click(); })()`); await wait(450);
    r = await p.eval(`({ price: document.querySelector('#service-sheet .price').textContent, lead: document.querySelector('.svc-detail__lead').textContent.slice(0, 40), wa: decodeURIComponent(document.querySelector('#service-sheet a[href^="https://wa.me"]').href.split('?text=')[1]), ctaTxt: document.querySelector('#service-sheet [data-open="trial"]').textContent.trim() })`);
    t(/\$450/.test(r.price) && /Registration fee/.test(r.price) && /instalments of \$200/.test(r.price), 'service sheet (cloned template) translated, prices in $ format', r.price);
    t(r.lead.startsWith('Our aim') && r.ctaTxt === 'Book the free trial', 'sheet text and button in English', JSON.stringify(r));
    t(r.wa === 'Hello EPHPHATHA, I would like to know more about: Mentorship & Coaching.', 'sheet WhatsApp message in English', r.wa);
    t((await leftover(p, 'en')).length === 0, 'EN: open sheet has no French text', JSON.stringify(await leftover(p, 'en')));
    await p.eval(`document.querySelector('#service-sheet [data-open="trial"]').click()`); await wait(500);
    r = await p.eval(`({ prog: document.querySelector('[data-progress-label]').textContent, ctx: document.querySelector('#trial [data-context]').textContent, pre: [...document.querySelectorAll('#trial input[name=langs]:checked')].map(i => i.value).join() })`);
    t(r.prog === 'Step 1 of 2' && r.ctx === 'Interest: Mentorship & Coaching', 'trial dialog: step label and context line in English', JSON.stringify(r));
    t(r.pre === 'Anglais,Portugais' || r.pre === 'Portugais,Anglais' || /Anglais/.test(r.pre), 'checkbox values stay French (what the form would send)', r.pre);
    await p.eval(`document.querySelector('#trial [data-next]').click()`);
    await p.eval(`document.querySelector('input[name=goal][value="Voyage"]').click(); document.querySelector('#trial [data-next]').click()`); await wait(200);
    await p.eval(`document.querySelector('#trial-phone').value = '12'; document.querySelector('#trial-name').value = 'A'; document.querySelector('#trial [data-submit]').click()`); await wait(150);
    r = await p.eval(`[...document.querySelectorAll('#trial [data-err]')].filter(e => !e.hidden).map(e => e.textContent)`);
    t(r.includes('Enter your name (2 characters minimum).') && r.some(x => x.startsWith('Enter a valid number')), 'validation messages in English', JSON.stringify(r));
    await p.eval(`document.querySelector('#trial-name').value = 'Jean Test'; document.querySelector('#trial-phone').value = '+243 823 960 150'; document.querySelector('#trial [data-submit]').click()`); await wait(1300);
    r = await p.eval(`({ ok: !document.querySelector('#trial [data-success]').hidden, dt: [...document.querySelectorAll('#trial [data-summary] dt')].map(d => d.textContent).join(), dd: [...document.querySelectorAll('#trial [data-summary] dd')].map(d => d.textContent).join(' / '), msg: document.querySelector('#trial .success__text').textContent.split(String.fromCharCode(160)).join(' '), wa: decodeURIComponent(document.querySelector('#trial [data-wa]').href.split('?text=')[1]) })`);
    t(r.ok && r.dt === 'Interest,Language(s),Goal,Name,Phone' && r.dd.startsWith('Mentorship & Coaching / English, Portuguese / Travel'), 'success summary in English, typed text untouched', JSON.stringify(r));
    t(/^Thank you Jean\. This is a simulation: no data has been sent\./.test(r.msg), 'success sentence (inline <strong>) in English', r.msg.slice(0, 90));
    t(r.wa.startsWith('Hello EPHPHATHA, I would like to book a free trial.') && /Language\(s\): English, Portuguese/.test(r.wa) && /Goal: Travel/.test(r.wa), 'WhatsApp message in English', r.wa.split(String.fromCharCode(10)).join(' | '));
    await p.eval(`EphI18n.set('pt')`);
    await p.eval(`document.querySelector('#trial .success__title') && 1`); await wait(200);
    r = await p.eval(`({ dt: [...document.querySelectorAll('#trial [data-summary] dt')].map(d => d.textContent).join(), dd: [...document.querySelectorAll('#trial [data-summary] dd')].map(d => d.textContent).slice(0, 3).join(' / '), wa: decodeURIComponent(document.querySelector('#trial [data-wa]').href.split('?text=')[1]).split(String.fromCharCode(10))[0] })`);
    t(r.dt === 'Interesse,Língua(s),Objetivo,Nome,Telefone' && r.dd === 'Mentorship & Coaching / Inglês, Português / Viagem', 'switching to Portuguese while the dialog shows its result re-translates it', JSON.stringify(r));
    t(r.wa === 'Olá EPHPHATHA, gostaria de reservar uma experiência gratuita.', 'and its WhatsApp link', r.wa);
    t((await leftover(p, 'pt')).length === 0, 'PT: open dialog has no French text', JSON.stringify(await leftover(p, 'pt')));
    // typed text that happens to be a dictionary word ("Soir" = Evening) must stay exactly as typed
    await p.eval(`EphI18n.set('en')`); await wait(150);
    await p.eval(`document.querySelector('#trial [data-close]') && document.querySelector('#trial [data-close]').click()`); await wait(450);
    await p.eval(`document.querySelector('#rappel [data-open="trial"]').click()`); await wait(600);
    await p.eval(`document.querySelector('input[name=langs][value="Français"]').click(); document.querySelector('input[name=goal][value="Personnel"]').click(); document.querySelector('[data-next]').click()`); await wait(200);
    await p.eval(`document.querySelector('#trial-name').value = 'Soir'; document.querySelector('#trial-phone').value = '+243 823 960 150'; document.querySelector('#trial [data-submit]').click()`); await wait(1300);
    r = await p.eval(`({ dd: [...document.querySelectorAll('#trial [data-summary] dd')].map(d => d.textContent), first: document.querySelector('#trial [data-first-name]').textContent, wa: decodeURIComponent(document.querySelector('#trial [data-wa]').href.split('?text=')[1]) })`);
    t(r.dd.includes('Soir') && r.first === 'Soir' && /Name: Soir/.test(r.wa), 'a typed name that is also a dictionary word is never translated', JSON.stringify(r));
    await p.eval(`document.querySelector('#trial [data-close]') && document.querySelector('#trial [data-close]').click()`); await wait(400);
    t(p.logs.filter(l => !/favicon|PostHog\.js\] Events are being dropped/i.test(l.text)).length === 0, 'no console error in the dynamic flows', JSON.stringify(p.logs.slice(0, 3)));
    await p.eval(`sessionStorage.removeItem('${LS}')`);
    await p.close();

    // --- no overflow in English / Portuguese either (longer words than French), at phone and tablet widths
    for (const lg of ['en', 'pt']) for (const w of [320, 360, 390, 768]) {
      p = await open(skin, w, { reduced: true });
      await p.goto(`${BASE}${skin}/?lang=${lg}`, { wait: 500 });
      await p.eval(`document.querySelector('[data-toggle-list]')?.click()`);
      r = await p.eval(`(()=>{ const iw = window.innerWidth;
        const bad = [...document.querySelectorAll('body *')].filter(el => { const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.position === 'fixed') return false; if (el.closest('.layer, .menu, template, .skip, .sr, [hidden], .hero__blob')) return false; return b.right > iw + 1 || b.left < -1; }).slice(0, 4).map(el => el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' [' + Math.round(el.getBoundingClientRect().left) + ',' + Math.round(el.getBoundingClientRect().right) + ']');
        const clipped = [...document.querySelectorAll('h1, h2, h3, p, a, button, span')].filter(el => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' && el.clientWidth > 0 && !el.closest('.layer, .menu, template, [hidden]')).slice(0, 4).map(el => el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]);
        return { sw: document.documentElement.scrollWidth, iw, bad, clipped }; })()`);
      t(r.sw <= r.iw && r.bad.length === 0 && r.clipped.length === 0, `no overflow or clipped text in ${lg.toUpperCase()} @${w}px`, JSON.stringify(r));
      await p.eval(`sessionStorage.removeItem('${LS}')`);
      await p.close();
    }

    // --- phone: the mobile menu follows the device language; header still fits at 320 px in the longest language
    p = await open(skin, 390, { reduced: true });
    await p.goto(`${BASE}${skin}/?lang=en`, { wait: 500 });
    await clickVisible(p, '.hdr [data-menu-toggle]'); await wait(450);
    await wait(250);
    r = await p.eval(`({ open: document.querySelector('#menu').classList.contains('is-open'), lang: document.documentElement.lang, first: document.querySelector('#menu .menu__nav a').textContent, cta: document.querySelector('#menu .pill-cta').textContent.trim() })`);
    t(r.open && r.lang === 'en' && r.first === 'Services' && r.cta === 'Book a free trial', 'mobile menu texts follow the device language', JSON.stringify(r));
    await p.close();
    for (const lg of ['fr', 'en', 'pt']) {
      p = await open(skin, 320, { reduced: true });
      await p.goto(`${BASE}${skin}/?lang=${lg}`, { wait: 500 });
      r = await p.eval(`(()=>{ const b = document.querySelector('.hdr .menu-btn').getBoundingClientRect(), br = document.querySelector('.hdr .brand').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, btn: Math.round(b.width), right: Math.round(b.right), overlap: br.right > b.left } })()`);
      t(r.sw <= 320 && r.btn >= 44 && r.right <= 320 && !r.overlap, `header fits at 320px in ${lg.toUpperCase()} (burger ${r.btn}px, no overlap)`, JSON.stringify(r));
      await p.eval(`sessionStorage.removeItem('${LS}')`);
      await p.close();
    }
  }
}

console.log(`\n==== ${pass} passed, ${fail} failed ====`);
if (failures.length) { console.log('\nFAILURES:'); failures.forEach(f => console.log(' - ' + f)); }
chrome.close(); server.close();
process.exit(fail ? 1 : 0);
