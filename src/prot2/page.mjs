// "Forêt & terracotta": warm, friendly direction (third design of EPHPHATHA Redesign Directions.pdf).
import { SITE, SERVICES, LANGUAGES, APPROACH, FOOTER, waLink, WA_DEFAULT } from '../../content/content.mjs';
import { esc, nb, icon, img, serviceSheet, serviceTemplates, trialSheet, faqAccordion } from '../shared/html.mjs';
import { analyticsScript } from '../shared/analytics.mjs';

const TITLE = 'EPHPHATHA · Mentorat linguistique à Kinshasa';
const DESC = 'Mentorat linguistique et formations à Kinshasa : un accompagnement personnalisé pour les adultes comme pour les enfants. Première prise de contact gratuite.';
const URL = `${SITE.url}/`;
const API_URL = process.env.EPH_API_URL || '';   // ex. '/api' (même origine) ou 'http://localhost:4000/api'

const NAV = [
  ['services', 'Services'], ['mission', 'Qui sommes-nous'], ['faq', 'Questions'], ['langues', 'Langues'],
];

function card(s, i) {
  const avail = s.status === 'available';
  return `<article class="card ${avail ? 'card--cream' : 'card--sand'} card--${s.id}" data-reveal="${(i % 3) * 70}">
      <div class="card__row">
        <h3 class="card__title"><button class="card__btn" type="button" data-service-open="${s.id}" aria-haspopup="dialog">${esc(s.title)}</button></h3>
        <span class="status status--${s.status}">${avail ? 'Disponible' : 'Bientôt'}</span>
      </div>
      <p class="card__text">${esc(s.cardText)}</p>
      <span class="card__go" aria-hidden="true">${icon('arrow-right')}</span>
    </article>`;
}

function chipButton(l, soon) {
  return `<button class="lchip${soon ? ' lchip--soon' : ''}" type="button" aria-pressed="false" data-lang="${esc(l.name)}" data-native="${esc(l.native)}" data-line="${esc(l.line)}"${soon ? ' data-soon' : ''}>${soon ? '' : icon('check', 'lchip__tick')}<span>${esc(l.name)}</span></button>`;
}

export function page({ css, js, i18n }) {
  const missions = APPROACH.missions.map((m, i) => `
        <li class="mcard" data-reveal="${i * 70}"><span class="mcard__n" aria-hidden="true">${i + 1}</span><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></li>`).join('');
  const benefits = APPROACH.benefits.map(b => `<li>${icon('check')}<span>${esc(b)}</span></li>`).join('');

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESC)}">
<meta name="theme-color" content="#f4ebdc">
<meta name="color-scheme" content="light">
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
<link rel="preload" href="assets/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.className+=' js'</script>
<style>${css}</style>
</head>
<body class="p2" id="top">
<a class="skip" href="#contenu">Aller au contenu</a>

<header class="hdr" data-header>
  <div class="wrap hdr__in">
    <a class="brand" href="#top" aria-label="ephphatha, haut de page"><img class="brand__logo" src="assets/img/logo-header.png" width="480" height="178" alt=""></a>
    <nav class="nav" aria-label="Navigation principale">${NAV.map(([id, label]) => `<a href="#${id}" data-spy>${label}</a>`).join('')}</nav>
    <a class="pill-cta pill-cta--sm hdr__cta" href="#rappel" data-scroll-focus="#rappel"><span>Essai gratuit</span><span class="pill-cta__go" aria-hidden="true">${icon('arrow-right')}</span></a>
    <button class="menu-btn" type="button" data-menu-toggle aria-expanded="false" aria-controls="menu" aria-label="Ouvrir le menu"><span></span><span></span></button>
  </div>
</header>

<div class="menu" id="menu" data-layer role="dialog" aria-modal="true" aria-label="Menu">
  <div class="wrap menu__in">
    <div class="menu__top">
      <span class="brand brand--light"><img class="brand__logo" src="assets/img/logo-header.png" width="480" height="178" alt=""></span>
      <button class="menu-btn menu-btn--close" type="button" data-menu-toggle data-autofocus aria-expanded="false" aria-label="Fermer le menu">${icon('close')}</button>
    </div>
    <nav class="menu__nav" aria-label="Menu">${[...NAV, ['rappel', 'Contact']].map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav>
    <div class="menu__foot">
      <a class="pill-cta pill-cta--block" href="#rappel" data-scroll-focus="#rappel"><span>Réserver un essai gratuit</span><span class="pill-cta__go" aria-hidden="true">${icon('arrow-right')}</span></a>
      <ul class="menu__contact">
        <li><a href="${SITE.phoneHref}">${icon('phone')}<span>${SITE.phoneDisplay}</span></a></li>
        <li><a href="mailto:${SITE.email}">${icon('mail')}<span>${SITE.email}</span></a></li>
        <li><a href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Écrire sur WhatsApp</span></a></li>
      </ul>
    </div>
  </div>
</div>

<main id="contenu" tabindex="-1">

  <section class="hero-sec" aria-labelledby="hero-title">
    <div class="wrap">
      <div class="hero">
        <span class="hero__blob hero__blob--a" aria-hidden="true"></span>
        <span class="hero__blob hero__blob--b" aria-hidden="true"></span>
        <div class="hero__copy">
          <p class="tag" data-reveal>Be opened</p>
          <h1 class="h1" id="hero-title" data-reveal="60" data-i18n-block>Apprenez comme un enfant, <span class="nw">exprimez-vous</span> comme un adulte.</h1>
          <p class="lead" data-reveal="120">Mentorat et accompagnement linguistique à Kinshasa, pour les adultes comme pour les enfants.</p>
          <a class="pill-cta" href="#rappel" data-scroll-focus="#rappel" data-reveal="180"><span>Réserver un essai gratuit</span><span class="pill-cta__go" aria-hidden="true">${icon('arrow-right')}</span></a>
        </div>
        <figure class="hero__media" data-reveal="120">
          ${img('hero-mentor', { hero: true, lazy: false, sizes: '(min-width: 960px) 44vw, 92vw', cls: 'hero__img' })}
          <ul class="hero__chips" aria-label="En bref"><li>Kinshasa</li><li>Adultes &amp; enfants</li><li>${LANGUAGES.available.length} langues</li></ul>
        </figure>
      </div>
    </div>
  </section>

  <section class="sec" id="services" aria-labelledby="services-title">
    <div class="wrap">
      <header class="sec__head" data-reveal>
        <p class="kicker">Nos services</p>
        <h2 class="h2" id="services-title">Des solutions pour chaque personne</h2>
      </header>
      <div class="svc-list" id="svc-list">
        ${SERVICES.map(card).join('\n')}
      </div>
      <button class="btn btn--ghost svc-more" type="button" data-toggle-list="#svc-list" data-more="Voir les ${SERVICES.length} services" data-less="Réduire la liste" aria-expanded="false" aria-controls="svc-list"><span data-label>Voir les ${SERVICES.length} services</span>${icon('arrow-right')}</button>
    </div>
  </section>

  <section class="sec" id="mission" aria-label="Qui sommes-nous ?">
    <div class="wrap">
      <div class="mission-card" data-reveal>
        <p class="mission-card__k">Qui sommes-nous ?</p>
        <p class="mission-card__t">Nous aidons chacun à surmonter la peur de l’erreur et à parler avec confiance, grâce à l’instinct d’acquisition.</p>
        <a class="mission-card__link" href="#approche">Notre mission</a>
      </div>
    </div>
  </section>

  <section class="sec sec--tight" id="approche" aria-labelledby="approche-title">
    <div class="wrap approach">
      <div class="approach__intro" data-reveal>
        <p class="kicker">Notre approche</p>
        <h2 class="h2" id="approche-title" data-i18n-block>${nb(APPROACH.title)}</h2>
        <p class="approach__lead">${esc(APPROACH.lead)}</p>
        <p class="approach__text" data-i18n-block>${nb(APPROACH.nameText)}</p>
      </div>
      <ul class="mcards">${missions}</ul>
      <div class="benefits" data-reveal>
        <h3>${esc(APPROACH.benefitsTitle)}</h3>
        <ul>${benefits}</ul>
      </div>
    </div>
  </section>

  <section class="sec" id="faq" aria-labelledby="faq-title">
    <div class="wrap faq">
      <header class="sec__head" data-reveal>
        <p class="kicker">Questions fréquentes</p>
        <h2 class="h2" id="faq-title">Avant de commencer</h2>
      </header>
      <div data-reveal="60">${faqAccordion('faq')}</div>
    </div>
  </section>

  <section class="sec" aria-label="Choisir une langue et commencer">
    <div class="wrap duo">
      <div class="duo__lang" id="langues">
        <h2 class="kicker" data-reveal>Choisissez votre langue</h2>
        <div class="lchips" role="group" aria-label="Langues" data-lang-group data-multi data-info="#lang-info" data-reveal="60">
          ${LANGUAGES.available.map(l => chipButton(l, false)).join('\n          ')}
          ${LANGUAGES.soon.map(l => chipButton(l, true)).join('\n          ')}
        </div>
        <p class="help">Les langues en beige arrivent bientôt.</p>
        <div class="lang-info" id="lang-info" aria-live="polite">
          <p class="lang-info__hint">Touchez une langue pour en savoir plus : vous pouvez en choisir plusieurs.</p>
          <div class="lang-info__pick">
            <p class="lang-info__title" data-info-title></p>
            <p class="lang-info__line" data-info-line></p>
            <a class="link-go" href="#rappel" data-scroll-focus="#rappel" data-info-action><span data-info-action-label>Commencer</span>${icon('arrow-right')}</a>
          </div>
        </div>
      </div>

      <div class="duo__form" id="rappel">
        <div class="form-card" data-reveal="80">
          <h2 class="form-card__title" id="rappel-title">Votre première séance est offerte.</h2>
          <p class="form-card__lead">Parlez-nous de votre objectif, on s’occupe du reste.</p>
          <button class="pill-cta pill-cta--block" type="button" data-open="trial"><span>Réserver maintenant</span><span class="pill-cta__go" aria-hidden="true">${icon('arrow-right')}</span></button>
          <a class="cta-wa" href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Ou écrire sur WhatsApp</span></a>
        </div>
      </div>

      <div class="duo__direct" data-reveal>
        <p class="direct__title">Vous préférez nous écrire ?</p>
        <ul class="direct">
          <li><a href="${SITE.phoneHref}"><span class="direct__ico">${icon('phone')}</span><span>${SITE.phoneDisplay}</span></a></li>
          <li><a href="mailto:${SITE.email}"><span class="direct__ico">${icon('mail')}</span><span>${SITE.email}</span></a></li>
          <li><a href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener"><span class="direct__ico">${icon('whatsapp')}</span><span>Écrire sur WhatsApp</span></a></li>
        </ul>
      </div>
    </div>
  </section>

</main>

<footer class="ftr">
  <div class="wrap ftr__in">
    <div class="ftr__brand">
      <img class="ftr__logo" src="assets/img/logo-footer-white.png" width="560" height="209" alt="EPHPHATHA" loading="lazy">
      <p class="ftr__tag">${esc(FOOTER.tagline)}</p>
      <p class="ftr__motto">${esc(FOOTER.motto)}</p>
    </div>
    <ul class="ftr__contact">
      <li><a href="${SITE.phoneHref}">${icon('phone')}<span>${SITE.phoneDisplay}</span></a></li>
      <li><a href="mailto:${SITE.email}">${icon('mail')}<span>${SITE.email}</span></a></li>
      <li><span class="ftr__city">${icon('pin')}<span>${SITE.city}</span></span></li>
      <li><a href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>WhatsApp</span></a></li>
    </ul>
    <ul class="ftr__links" aria-label="Pages">${NAV.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}<li><a href="#rappel">Contact</a></li></ul>
    <p class="ftr__legal">${esc(FOOTER.rights)}</p>
  </div>
</footer>

${serviceSheet()}
${trialSheet()}
${serviceTemplates()}

<script>window.EPH_CONFIG=${JSON.stringify({ whatsapp: SITE.whatsapp, apiUrl: API_URL })};</script>
${analyticsScript()}
<script>${i18n.dictionary}</script>
<script>${i18n.engine}</script>
<script>${js}</script>
</body>
</html>
`;
}
