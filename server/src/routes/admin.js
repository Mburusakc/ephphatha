import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { verifyPassword } from '../passwords.js';
import { COOKIE, signSession, sessionUser, requireAdmin } from '../middleware/session.js';

export const adminRouter = Router();

// Login : 5 tentatives / 15 min / IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests' },
});

adminRouter.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const username = String((req.body && req.body.username) || '').trim().slice(0, 60);
    const password = String((req.body && req.body.password) || '');
    // Réponse identique pour "inconnu" et "mauvais mot de passe" : pas d'énumération
    const fail = () => res.status(401).json({ error: 'invalid_credentials' });
    if (!username || !password) return fail();

    const [rows] = await pool.query('SELECT password_hash, token_version FROM admin_users WHERE username = ?', [username]);
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) return fail();

    res.cookie(COOKIE, signSession(username, rows[0].token_version), {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 8 * 3600 * 1000,
      path: '/',
    });
    res.json({ ok: true, username });
  } catch (e) { next(e); }
});

// Qui suis-je ? (utilisé par le dashboard pour savoir quel compte est connecté)
adminRouter.get('/me', requireAdmin, (req, res) => {
  const username = sessionUser(req);
  res.json({ username: username || null, via: username ? 'session' : 'api-key' });
});

adminRouter.post('/logout', async (req, res, next) => {
  try {
    // Incrémente token_version : invalide toutes les sessions de l'utilisateur côté serveur,
    // même si le navigateur garde le cookie.
    const username = sessionUser(req);
    if (username) {
      await pool.query('UPDATE admin_users SET token_version = token_version + 1 WHERE username = ?', [username]);
    }
    // Attributs identiques à ceux du login : sinon certains navigateurs refusent la suppression
    res.clearCookie(COOKIE, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});
