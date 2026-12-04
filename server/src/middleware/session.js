import crypto from 'node:crypto';
import { config } from '../config.js';

// Session admin : cookie HttpOnly signé HMAC (pas de JWT, pas de store — suffisant ici).
// Format : "expiration.username_b64.signature" — la signature couvre les trois parties.
export const COOKIE = 'eph_admin';
const TTL_MS = 8 * 3600 * 1000;   // 8 h

const secret = () => config.apiKey + ':admin-session';

export function signSession(username) {
  const exp = Date.now() + TTL_MS;
  const u = Buffer.from(String(username), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(`admin.${exp}.${u}`).digest('hex');
  return `${exp}.${u}.${sig}`;
}

// Renvoie { username } si le cookie est valide, null sinon.
export function verifySession(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [expS, u, sig] = parts;
  const exp = Number(expS);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = crypto.createHmac('sha256', secret()).update(`admin.${expS}.${u}`).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return { username: Buffer.from(u, 'base64url').toString('utf8') }; } catch { return null; }
}

export function sessionUser(req) {
  const s = verifySession(getCookie(req, COOKIE));
  return s ? s.username : null;
}

export function getCookie(req, name) {
  const raw = req.get('cookie') || '';
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) {
      try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return ''; }
    }
  }
  return '';
}

/* Routes admin : soit un Bearer token / x-api-key (intégrations), soit le cookie de session
   du dashboard. Le POST /api/requests reste public et n'utilise pas ce middleware. */
export function requireAdmin(req, res, next) {
  const expected = Buffer.from(config.apiKey);
  const bearer = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  const key = (bearer ? bearer[1].trim() : '') || req.get('x-api-key') || '';
  const given = Buffer.from(key);
  if (given.length === expected.length && crypto.timingSafeEqual(given, expected)) return next();
  if (verifySession(getCookie(req, COOKIE))) return next();
  return res.status(401).json({ error: 'unauthorized' });
}
