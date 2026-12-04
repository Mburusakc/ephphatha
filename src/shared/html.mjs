// Shared markup builders. Both skins use the same class vocabulary (.btn, .chip, .field, .sheet, .acc …) and
// restyle it in their own CSS; behaviour lives in common.js and is driven by the data-attributes below.
import { SERVICES, FAQ, TRIAL, waLink, WA_DEFAULT } from '../../content/content.mjs';
import { fr } from '../../content/typo.mjs';

export const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Escaped text where "ouvre-toi" never breaks at its hyphen.
export const nb = s => esc(s).replace(/ouvre-toi/g, '<span class="nw">ouvre-toi</span>');

// Line icons on a 24 px grid (stroke = currentColor, set by CSS).
const ICONS = {
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'user-check': '<circle cx="9" cy="8" r="3.6"/><path d="M2.8 20c0-3.5 2.8-5.9 6.2-5.9s6.2 2.4 6.2 5.9"/><path d="m15.8 10.6 2 2 3.9-4"/>',
  building: '<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M15 9h3a2 2 0 0 1 2 2v10h-5M8 7.5h3M8 11.5h3M8 15.5h3"/>',
  chat: '<path d="M20.5 12a8 8 0 0 1-11.7 7.1L4 20l1-4.4A8 8 0 1 1 20.5 12Z"/><path d="M9 11.5h6M9 14.5h3.5"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4Z"/>',
  phone: '<path d="M5.5 4h3.6l1.8 4.6-2.3 1.4a10.8 10.8 0 0 0 5 5l1.4-2.3 4.6 1.8v3.6a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3.5 6a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/>',
  pin: '<path d="M12 21s-7-5.1-7-11a7 7 0 0 1 14 0c0 5.9-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  whatsapp: '<path d="M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.2-4.2A8.5 8.5 0 1 1 20.5 12Z"/><path d="M9.2 8.6c.2 2.9 2.4 5.3 5.6 6.4l1.3-1.3-2-1.2-1 .7a5 5 0 0 1-2.2-2.2l.7-1-1.2-2-1.2 1.6Z"/>',
};

export function icon(name, cls = '') {
  const body = ICONS[name];
  if (!body) throw new Error('unknown icon ' + name);
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export const IMG_INFO = {
  mentorat: { w: 720, h: 405, alt: 'Un mentor et un apprenant échangent autour d’un ordinateur portable, dans un café lumineux.' },
  entreprises: { w: 720, h: 396, alt: 'Un formateur présente devant un tableau blanc à des participants installés autour d’une table.' },
  club: { w: 720, h: 405, alt: 'Un groupe de personnes assises en cercle discutent dans une salle chaleureuse.' },
  formations: { w: 720, h: 396, alt: 'Des participants, vus de dos, suivent une formation dans une salle claire.' },
  evenements: { w: 720, h: 396, alt: 'Le public d’une conférence suit un intervenant devant un grand écran.' },
  partenariat: { w: 720, h: 396, alt: 'Une poignée de main au-dessus d’une table, à côté de documents et de stylos.' },
  'hero-mentor': { w: 720, h: 405, alt: 'Un mentor souriant échange avec une apprenante devant un ordinateur portable.' },
};

export function img(name, { cls = '', sizes = '', lazy = true, hero = false } = {}) {
  const i = IMG_INFO[name];
  const big = hero ? ` srcset="assets/img/${name}-720.webp 720w, assets/img/${name}-1400.webp 1400w"` + (sizes ? ` sizes="${sizes}"` : '') : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="assets/img/${name}-720.webp"${big} width="${i.w}" height="${i.h}" alt="${esc(i.alt)}" ${lazy ? 'loading="lazy" ' : 'fetchpriority="high" '}decoding="async">`;
}

/* ---------------------------------------------------------------- service sheet + per-service templates */
export function serviceSheet() {
  return `<div class="layer" id="service-sheet" data-layer role="dialog" aria-modal="true" aria-labelledby="svc-title">
  <div class="layer__backdrop" data-close></div>
  <div class="sheet" data-sheet>
    <button class="sheet__close" type="button" data-close aria-label="Fermer">${icon('close')}</button>
    <div class="sheet__scroll" data-sheet-scroll><div data-sheet-body></div></div>
  </div>
</div>`;
}

const statusLabel = s => (s.status === 'available' ? 'Disponible' : 'Bientôt');

function priceBlock(p) {
  if (!p) return '';
  const rows = p.rows.map(r => `<div class="price__row"><span>${esc(r.label)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><strong>${esc(r.value)}</strong></div>`).join('');
  return `<div class="price"><p class="price__title">Tarif du mentorat individuel</p>${rows}<div class="price__row price__row--total"><span>${esc(p.total.label)}</span><strong>${esc(p.total.value)}</strong></div><p class="price__foot">${esc(p.foot)}</p></div>`;
}

export function serviceTemplates() {
  return SERVICES.map(s => {
    const avail = s.status === 'available';
    const subject = `Intérêt : ${s.title}`;
    const primary = avail
      ? `<button class="btn btn--primary" type="button" data-open="trial"${s.mode ? ` data-mode="${s.mode}"` : ''} data-subject="${esc(subject)}"><span>${esc(s.cta)}</span>${icon('arrow-right')}</button>`
      : `<button class="btn btn--primary" type="button" data-open="trial" data-mode="notify" data-subject="${esc('Programme : ' + s.title)}"><span>Être informé(e) du lancement</span>${icon('arrow-right')}</button>`;
    const wa = waLink(`Bonjour EPHPHATHA, je souhaite en savoir plus sur : ${fr(s.title)}.`);
    return `<template id="svc-${s.id}" data-title="${esc(s.title)}">
<article class="svc-detail">
  <figure class="svc-detail__media">${img(s.image, { sizes: '(min-width: 720px) 640px, 100vw' })}</figure>
  <div class="svc-detail__body">
    <p class="eyebrow">${esc(s.kicker)}</p>
    <div class="svc-detail__head"><h2 class="sheet__title" id="svc-title" tabindex="-1">${esc(s.title)}</h2><span class="status status--${s.status}">${statusLabel(s)}</span></div>
    <p class="svc-detail__lead">${esc(s.long)}</p>
    <ul class="checks">${s.details.map(d => `<li>${icon('check')}<span>${esc(d)}</span></li>`).join('')}</ul>
    ${priceBlock(s.price)}
    ${avail ? '' : '<p class="svc-detail__soon">Ce programme n’est pas encore ouvert. Laissez-nous votre contact : nous vous prévenons dès son lancement.</p>'}
    <div class="svc-detail__actions">${primary}<a class="btn btn--ghost" href="${wa}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Poser une question</span></a></div>
  </div>
</article>
</template>`;
  }).join('\n');
}

/* ---------------------------------------------------------------- trial dialog (4 steps: choices, contact, success) */
const chip = (name, type, value, id) => `<label class="chip"><input type="${type}" name="${name}" value="${esc(value)}"${id ? ` id="${id}"` : ''}><span class="chip__box">${esc(value)}</span></label>`;

export function trialSheet() {
  const grp = (legend, name, type, values, { required = false, msg = '', optional = false } = {}) => `
      <fieldset class="group" data-field${required ? ` data-group-required="${name}" data-group-msg="${esc(msg)}"` : ''}>
        <legend class="group__label">${esc(legend)}${optional ? ' <span class="group__opt">facultatif</span>' : ''}</legend>
        <div class="chips">${values.map(v => chip(name, type, v)).join('')}</div>
        <p class="field__err" id="trial-err-${name}" data-err="${name}" hidden></p>
      </fieldset>`;
  return `<div class="layer" id="trial" data-layer role="dialog" aria-modal="true" aria-labelledby="trial-title">
  <div class="layer__backdrop" data-close></div>
  <div class="sheet sheet--form" data-sheet>
    <button class="sheet__close" type="button" data-close aria-label="Fermer">${icon('close')}</button>
    <div class="sheet__scroll" data-sheet-scroll>
      <form class="form" data-form="trial" novalidate>
        <header class="form__head" data-success-hide>
          <p class="eyebrow" data-mode-text data-trial="Essai gratuit" data-notify="Être informé(e)" data-quote="Formation externe">Essai gratuit</p>
          <h2 class="sheet__title" id="trial-title" tabindex="-1" data-autofocus data-mode-text data-trial="Réservez votre première séance" data-notify="Être informé(e) du lancement" data-quote="Demandez une proposition">Réservez votre première séance</h2>
          <p class="sheet__lead" data-mode-text data-trial="Dites-nous ce que vous cherchez : l’équipe vous recontacte pour organiser une première prise de contact gratuite." data-notify="Laissez-nous votre contact : nous vous prévenons dès son ouverture." data-quote="Laissez-nous votre contact : l’équipe vous recontacte pour construire avec vous un programme adapté à votre organisation.">Dites-nous ce que vous cherchez : l’équipe vous recontacte pour organiser une première prise de contact gratuite.</p>
          <p class="form__context" data-context hidden></p>
          <div class="progress" data-progress><span class="progress__label" data-progress-label>Étape 1 sur 2</span><span class="progress__track" aria-hidden="true"><i data-progress-bar></i></span></div>
        </header>

        <div data-step="1" data-success-hide>
          <h3 class="step__title" data-step-title>Votre objectif</h3>
          ${grp('Langue(s) souhaitée(s)', 'langs', 'checkbox', TRIAL.languages, { required: true, msg: 'Choisissez au moins une langue.' })}
          ${grp('Objectif principal', 'goal', 'radio', TRIAL.goals, { required: true, msg: 'Choisissez un objectif.' })}
          ${grp('Niveau actuel estimé', 'level', 'radio', TRIAL.levels, { optional: true })}
          <div class="form__actions"><button class="btn btn--primary btn--block" type="button" data-next><span>Continuer</span>${icon('arrow-right')}</button></div>
        </div>

        <div data-step="2" data-success-hide hidden>
          <h3 class="step__title" data-step-title data-mode-text data-trial="Vos coordonnées" data-notify="Vos coordonnées" data-quote="Vos coordonnées">Vos coordonnées</h3>
          <div class="field" data-field>
            <label class="field__label" for="trial-name">Nom complet</label>
            <input class="field__input" id="trial-name" name="name" type="text" autocomplete="name" placeholder="Votre nom" data-validate="name">
            <p class="field__err" id="trial-err-name" data-err="name" hidden></p>
          </div>
          <div class="field" data-field>
            <label class="field__label" for="trial-phone">Téléphone / WhatsApp</label>
            <input class="field__input" id="trial-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+243 …" data-validate="phone">
            <p class="field__err" id="trial-err-phone" data-err="phone" hidden></p>
          </div>
          <div class="field" data-field data-for="trial quote">
            <label class="field__label" for="trial-email">Adresse e-mail <span class="group__opt">facultatif</span></label>
            <input class="field__input" id="trial-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="vous@exemple.com" data-validate="email">
            <p class="field__err" id="trial-err-email" data-err="email" hidden></p>
          </div>
          <div data-for="trial">${grp('Disponibilités', 'slots', 'checkbox', TRIAL.slots, { optional: true })}</div>
          <div class="form__actions form__actions--split">
            <button class="btn btn--ghost" type="button" data-prev data-for="trial">${icon('arrow-right', 'ico--flip')}<span>Retour</span></button>
            <button class="btn btn--primary" type="submit" data-submit><span data-label data-mode-text data-trial="Envoyer ma demande" data-notify="Me prévenir" data-quote="Demander une proposition">Envoyer ma demande</span>${icon('arrow-right')}</button>
          </div>
          <p class="field__err" data-submit-err hidden></p>
          <p class="form__note">En envoyant ce formulaire, vous acceptez d’être recontacté(e) par l’équipe EPHPHATHA.</p>
          <div class="hp" hidden aria-hidden="true"><label>Ne pas remplir<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
        </div>

        ${successBlock('trial')}
      </form>
    </div>
  </div>
</div>`;
}

export function successBlock(prefix) {
  return `<div class="form__success" data-success hidden>
          <span class="success__icon">${icon('check')}</span>
          <h2 class="sheet__title success__title" data-success-title>Demande enregistrée</h2>
          <p class="success__text">Merci <strong data-first-name data-eph-skip></strong><span data-sim-text>. Ceci est une simulation : <strong>aucune donnée n’a été envoyée</strong>. Sur le site officiel, l’équipe vous recontacterait ensuite.</span><span data-real-text hidden>. Votre demande a bien été enregistrée : l’équipe EPHPHATHA vous recontactera rapidement.</span></p>
          <dl class="summary" data-summary></dl>
          <div class="form__actions form__actions--col">
            <a class="btn btn--primary" data-wa href="${waLink(WA_DEFAULT)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Poursuivre sur WhatsApp</span></a>
            <button class="btn btn--ghost" type="button" data-reset><span>Nouvelle demande</span></button>
            ${prefix === 'trial' ? '<button class="btn btn--ghost" type="button" data-close><span>Fermer</span></button>' : ''}
          </div>
        </div>`;
}

/* ---------------------------------------------------------------- FAQ accordion */
export function faqAccordion(idPrefix = 'faq') {
  return `<div class="acc" data-acc>${FAQ.map((f, i) => `
    <div class="acc__item" data-acc-item>
      <h3 class="acc__q"><button class="acc__btn" type="button" id="${idPrefix}-q${i}" aria-controls="${idPrefix}-a${i}" aria-expanded="false" data-acc-btn><span>${esc(f.q)}</span><span class="acc__icon" aria-hidden="true">${icon('plus')}</span></button></h3>
      <div class="acc__panel" id="${idPrefix}-a${i}" role="region" aria-labelledby="${idPrefix}-q${i}" data-acc-panel><div class="acc__inner"><p>${esc(f.a)}</p></div></div>
    </div>`).join('')}
  </div>`;
}
