import crypto from 'node:crypto';
import { config } from '../config.js';
import { pool } from '../db.js';

// Session admin : cookie HttpOnly signé HMAC (pas de JWT, pas de store — suffisant ici).
// Format : "expiration.username_b64.tokenVersion.signature" — la signature couvre les parties.
// tokenVersion est vérifié en base : le logout l'incrémente et invalide les sessions existantes.
export const COOKIE = 'eph_admin';
const TTL_MS = 8 * 3600 * 1000;   // 8 h

const secret = () => config.apiKey + ':admin-session';

export function signSession(username, tokenVersion = 0) {
  const exp = Date.now() + TTL_MS;
  const u = Buffer.from(String(username), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(`admin.${exp}.${u}.${tokenVersion}`).digest('hex');
  return `${exp}.${u}.${tokenVersion}.${sig}`;
}

// Renvoie { username, tokenVersion } si le cookie est valide, null sinon.
export function verifySession(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [expS, u, tvS, sig] = parts;
  const exp = Number(expS);
  const tokenVersion = Number(tvS);
  if (!Number.isFinite(exp) || exp < Date.now() || !Number.isInteger(tokenVersion)) return null;
  const expected = crypto.createHmac('sha256', secret()).update(`admin.${expS}.${u}.${tvS}`).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { return { username: Buffer.from(u, 'base64url').toString('utf8'), tokenVersion }; } catch { return null; }
}

export function sessionUser(req) {
  const s = verifySession(getCookie(req, COOKIE));
  return s ? s.username : null;
}

// La session n'est valide que si son tokenVersion correspond à celui en base
// (le logout incrémente token_version → toutes les sessions de l'utilisateur sont révoquées).
async function sessionValid(s) {
  if (!s) return false;
  const [rows] = await pool.query('SELECT token_version FROM admin_users WHERE username = ?', [s.username]);
  return !!rows.length && Number(rows[0].token_version) === s.tokenVersion;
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
export async function requireAdmin(req, res, next) {
  try {
    const expected = Buffer.from(config.apiKey);
    const bearer = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    const key = (bearer ? bearer[1].trim() : '') || req.get('x-api-key') || '';
    const given = Buffer.from(key);
    if (given.length === expected.length && crypto.timingSafeEqual(given, expected)) return next();
    const s = verifySession(getCookie(req, COOKIE));
    if (s && await sessionValid(s)) return next();
    return res.status(401).json({ error: 'unauthorized' });
  } catch (e) { next(e); }
}
