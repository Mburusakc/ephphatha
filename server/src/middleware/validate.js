// Validation des demandes envoyées par les formulaires du site.
// Reflète les règles côté client (src/shared/common.js) + garde-fous côté serveur.

const TYPES = new Set(['trial', 'notify', 'quote', 'callback']);
const STATUSES = new Set(['new', 'contacted', 'closed']);
const PHONE_RE = /^\+?\d{8,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function phone(v) {
  const p = String(v || '').replace(/[\s().\-]/g, '').replace(/^00/, '+');
  return PHONE_RE.test(p) ? p : null;
}

function optArray(v, max = 10, len = 60) {
  const arr = Array.isArray(v) ? v : (v ? [v] : []);
  return arr.map(x => str(x, len)).filter(Boolean).slice(0, max);
}

// Renvoie { data } ou { error } — jamais d'exception.
export function validateRequest(body = {}) {
  const type = TYPES.has(body.type) ? body.type : 'trial';
  const name = str(body.name, 120);
  const ph = phone(body.phone || body.contact);
  const email = str(body.email, 190);

  if (name.length < 2) return { error: 'name: 2 caractères minimum.' };
  if (!ph) return { error: 'phone: numéro invalide.' };
  if (email && !EMAIL_RE.test(email)) return { error: 'email: adresse invalide.' };

  const goal = str(body.goal, 60);
  const level = str(body.level, 60);
  const langs = optArray(body.languages ?? body.langs);
  const slots = optArray(body.slots);

  return {
    data: {
      type,
      subject: str(body.subject, 190) || null,
      name,
      phone: ph,
      email: email || null,
      languages: langs.length ? JSON.stringify(langs) : null,
      goal: goal || null,
      level: level || null,
      slots: slots.length ? JSON.stringify(slots) : null,
      message: str(body.message, 2000) || null,
    },
  };
}

export function validateStatus(v) {
  return STATUSES.has(v) ? v : null;
}
