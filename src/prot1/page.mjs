// "Nuit & or": dark, modern direction (second design of EPHPHATHA Redesign Directions.pdf).
import { SITE, SERVICES, LANGUAGES, STEPS, APPROACH, FOOTER, waLink, WA_DEFAULT } from '../../content/content.mjs';
import { fr } from '../../content/typo.mjs';
import { esc, nb, icon, img, serviceSheet, serviceTemplates, trialSheet, faqAccordion } from '../shared/html.mjs';
import { analyticsScript } from '../shared/analytics.mjs';

const TITLE = '[PROTOTYPE] EPHPHATHA · Nuit & or · Mentorat linguistique à Kinshasa';
const DESC = 'Prototype de refonte du site EPHPHATHA (proposition « Nuit & or ») : mentorat et coaching linguistique à Kinshasa en français, anglais et portugais. Essai gratuit.';
const URL = `${SITE.url}/prot1/`;
const API_URL = process.env.EPH_API_URL || '';   // ex. '/api' (même origine) ou 'http://localhost:4000/api'

const NAV = [
  ['services', 'Services'], ['methode', 'Méthode'], ['langues', 'Langues'], ['approche', 'Approche'], ['faq', 'Questions'],
];

function serviceCard(s) {
  const avail = s.status === 'available';
  if (avail) {
    return `<article class="svc svc--main" data-reveal>
      <div class="svc__top"><span class="svc__icon">${icon(s.icon)}</span><span class="status status--available">Disponible</span></div>
      <h3 class="svc__title"><button class="svc__btn" type="button" data-service-open="${s.id}" aria-haspopup="dialog">${esc(s.title)}</button></h3>
      <p class="svc__text">${esc(s.short)}</p>
      <span class="svc__more" aria-hidden="true">En savoir plus ${icon('arrow-right')}</span>
    </article>`;
  }
  return `<article class="svc svc--soon" data-reveal>
      <h3 class="svc__title"><button class="svc__btn" type="button" data-service-open="${s.id}" aria-haspopup="dialog">${esc(s.title)}</button></h3>
      <p class="status status--soon">Bientôt</p>
      <span class="svc__plus" aria-hidden="true">${icon('plus')}</span>
    </article>`;
}

function stepItem(s, i) {
  const n = i + 1;
  return `<li class="step${i === 0 ? ' is-open' : ''}" data-acc-item>
        <h3 class="step__h"><button class="step__btn" type="button" id="step-b${n}" aria-controls="step-p${n}" aria-expanded="${i === 0}" data-acc-btn>
          <span class="step__num" aria-hidden="true">${n}</span>
          <span class="step__txt"><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></span>
        </button></h3>
        <div class="step__panel acc__panel" id="step-p${n}" role="region" aria-labelledby="step-b${n}" data-acc-panel><div class="acc__inner"><p>${esc(s.detail)}</p></div></div>
      </li>`;
}

function pill(l, soon) {
  return `<button class="pill${soon ? ' pill--soon' : ''}" type="button" aria-pressed="false" data-lang="${esc(l.name)}" data-native="${esc(l.native)}" data-line="${esc(l.line)}"${soon ? ' data-soon' : ''}>${esc(l.name)}</button>`;
}

export function page({ css, js }) {
  const mission = APPROACH.missions.map((m, i) => `
        <li class="mission" data-reveal="${i * 70}"><span class="mission__n" aria-hidden="true">0${i + 1}</span><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></li>`).join('');
  const benefits = APPROACH.benefits.map(b => `<li>${icon('check')}<span>${esc(b)}</span></li>`).join('');

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESC)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0e1116">
<meta name="color-scheme" content="dark">
<link rel="icon" href="assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="EPHPHATHA">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESC)}">
<meta property="og:url" content="${URL}">
<meta property="og:image" content="${URL}assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.className+=' js'</script>
<style>${css}</style>
</head>
<body class="p1" id="top">
<a class="skip" href="#contenu">Aller au contenu</a>

<header class="hdr" data-header>
  <div class="wrap hdr__in">
    <a class="brand" href="#top" aria-label="EPHPHATHA, haut de page"><img class="brand__logo" src="assets/img/logo-header.png" width="480" height="178" alt=""></a>
    <nav class="nav" aria-label="Navigation principale">${NAV.map(([id, label]) => `<a href="#${id}" data-spy>${label}</a>`).join('')}</nav>
    <button class="btn btn--gold btn--sm hdr__cta" type="button" data-open="trial" aria-haspopup="dialog">Essai gratuit</button>
    <button class="menu-btn" type="button" data-menu-toggle aria-expanded="false" aria-controls="menu" aria-label="Ouvrir le menu"><span></span><span></span></button>
  </div>
</header>

<div class="menu" id="menu" data-layer role="dialog" aria-modal="true" aria-label="Menu">
  <div class="wrap menu__in">
    <div class="menu__top">
      <span class="brand"><img class="brand__logo" src="assets/img/logo-header.png" width="480" height="178" alt=""></span>
      <button class="menu-btn menu-btn--close" type="button" data-menu-toggle aria-expanded="false" aria-label="Fermer le menu">${icon('close')}</button>
    </div>
    <nav class="menu__nav" aria-label="Menu">${NAV.map(([id, label], i) => `<a href="#${id}"><span>0${i + 1}</span>${label}</a>`).join('')}</nav>
    <div class="menu__foot">
      <button class="btn btn--gold btn--block" type="button" data-open="trial" aria-haspopup="dialog">Essai gratuit</button>
      <ul class="menu__contact">
        <li><a href="${SITE.phoneHref}">${icon('phone')}<span>${SITE.phoneDisplay}</span></a></li>
        <li><a href="mailto:${SITE.email}">${icon('mail')}<span>${SITE.email}</span></a></li>
        <li><a href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Écrire sur WhatsApp</span></a></li>
      </ul>
    </div>
  </div>
</div>

<main id="contenu" tabindex="-1">

  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero__grid">
      <div class="hero__copy">
        <p class="badge" data-reveal><span class="badge__dot" aria-hidden="true"></span>Be opened · Kinshasa</p>
        <h1 class="h1" id="hero-title" data-reveal="60">Apprenez comme un enfant. <em>Parlez comme un adulte.</em></h1>
        <p class="lead" data-reveal="120">Mentorat et coaching linguistique sur mesure. Un mentor, un plan, des progrès que vous ressentez dès les premières semaines.</p>
        <div class="hero__cta" data-reveal="180">
          <button class="btn btn--gold" type="button" data-open="trial" aria-haspopup="dialog">Essai gratuit</button>
          <a class="btn btn--ghost" href="#services">Programmes</a>
        </div>
      </div>
      <figure class="hero__media" data-reveal="120">
        ${img('mentorat', { hero: true, lazy: false, sizes: '(min-width: 960px) 46vw, 92vw', cls: 'hero__img' })}
        <figcaption class="hero__chip">${nb(fr('Ephphatha : « ouvre-toi »'))}</figcaption>
        <div class="stats">
          <p class="stat"><strong>1:1</strong><span>Suivi personnalisé</span></p>
          <p class="stat"><strong>3+</strong><span>Langues</span></p>
        </div>
      </figure>
    </div>
  </section>

  <section class="sec" id="services" aria-labelledby="services-title">
    <div class="wrap">
      <header class="sec__head" data-reveal>
        <p class="eyebrow">Nos services</p>
        <h2 class="h2" id="services-title">Une méthode, plusieurs formats.</h2>
      </header>
      <div class="svc-grid">${SERVICES.map(serviceCard).join('\n')}</div>
    </div>
  </section>

  <section class="sec" id="methode" aria-labelledby="methode-title">
    <div class="wrap">
      <h2 class="eyebrow" id="methode-title" data-reveal>Comment ça marche</h2>
      <ol class="steps" data-acc data-single data-keep-one>
      ${STEPS.map(stepItem).join('\n')}
      </ol>
    </div>
  </section>

  <section class="sec" id="langues" aria-labelledby="langues-title">
    <div class="wrap">
      <h2 class="eyebrow" id="langues-title" data-reveal>Langues</h2>
      <div class="pills" role="group" aria-label="Choisir une langue" data-lang-group data-info="#lang-info" data-reveal="80">
        <div class="pills__row">${LANGUAGES.available.map(l => pill(l, false)).join('\n        ')}</div>
        <div class="pills__row">${LANGUAGES.soon.map(l => pill(l, true)).join('\n        ')}</div>
      </div>
      <div class="lang-info" id="lang-info" aria-live="polite">
        <p class="lang-info__hint">Touchez une langue pour en savoir plus. Les langues en pointillés arrivent bientôt.</p>
        <div class="lang-info__pick">
          <p class="lang-info__title" data-info-title></p>
          <p class="lang-info__line" data-info-line></p>
          <button class="btn btn--ghost btn--sm" type="button" data-info-action data-open="trial" aria-haspopup="dialog"><span data-info-action-label>Réserver un essai</span>${icon('arrow-right')}</button>
        </div>
      </div>
    </div>
  </section>

  <section class="sec" id="approche" aria-labelledby="approche-title">
    <div class="wrap approach">
      <div class="approach__intro" data-reveal>
        <p class="eyebrow">Notre approche</p>
        <h2 class="h2" id="approche-title">${nb(APPROACH.title)}</h2>
        <p class="approach__lead">${esc(APPROACH.lead)}</p>
        <p class="approach__text">${nb(APPROACH.nameText)}</p>
      </div>
      <ul class="missions">${mission}</ul>
      <div class="benefits" data-reveal>
        <h3>${esc(APPROACH.benefitsTitle)}</h3>
        <ul>${benefits}</ul>
      </div>
    </div>
  </section>

  <section class="sec" id="faq" aria-labelledby="faq-title">
    <div class="wrap faq">
      <header class="sec__head" data-reveal>
        <p class="eyebrow">Questions fréquentes</p>
        <h2 class="h2" id="faq-title">Avant de commencer</h2>
      </header>
      <div data-reveal="60">${faqAccordion('faq')}</div>
    </div>
  </section>
  
  <section class="sec sec--cta" id="essai" aria-labelledby="cta-title">
    <div class="wrap">
      <div class="cta" data-reveal>
        <div class="cta__copy">
          <h2 class="cta__title" id="cta-title">Votre première séance est offerte.</h2>
          <p>Parlez-nous de votre objectif, on s’occupe du reste.</p>
        </div>
        <div class="cta__actions">
          <button class="btn btn--dark btn--block" type="button" data-open="trial" aria-haspopup="dialog">Réserver maintenant</button>
          <a class="btn btn--outline-dark btn--block" href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Ou écrire sur WhatsApp</span></a>
        </div>
      </div>
    </div>
  </section>

</main>

<footer class="ftr">
  <div class="wrap ftr__in">
    <div class="ftr__brand">
      <img class="ftr__logo" src="assets/img/logo-footer-white.png" width="560" height="209" alt="EPHPHATHA" loading="lazy">
      <p class="ftr__tag">${esc(FOOTER.tagline)}</p>
    </div>
    <ul class="ftr__contact">
      <li><a href="${SITE.phoneHref}">${SITE.phoneDisplay}</a></li>
      <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
      <li>${SITE.city}</li>
      <li><a href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">WhatsApp</a></li>
    </ul>
    <ul class="ftr__links" aria-label="Pages">${NAV.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}</ul>
    <p class="ftr__legal">${esc(FOOTER.rights)} <span>${esc(FOOTER.motto)}</span></p>
  </div>
</footer>

${serviceSheet()}
${trialSheet()}
${serviceTemplates()}

<script>window.EPH_CONFIG=${JSON.stringify({ whatsapp: SITE.whatsapp, apiUrl: API_URL })};</script>
${analyticsScript()}
<script>${js}</script>
</body>
</html>
`;
}
