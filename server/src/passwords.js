import crypto from 'node:crypto';

// Hachage des mots de passe admin : scrypt (intégré à Node, pas de dépendance native).
// Format stocké : "sel_hex:hash_hex"

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const i = stored.indexOf(':');
  if (i < 1) return false;
  const salt = stored.slice(0, i);
  const expected = Buffer.from(stored.slice(i + 1), 'hex');
  if (!expected.length) return false;
  const test = crypto.scryptSync(String(password || ''), salt, expected.length);
  return test.length === expected.length && crypto.timingSafeEqual(test, expected);
}
