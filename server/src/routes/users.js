import { Router } from 'express';
import { pool } from '../db.js';
import { hashPassword } from '../passwords.js';
import { requireAdmin, sessionUser } from '../middleware/session.js';

export const usersRouter = Router();
usersRouter.use(requireAdmin);   // toutes les routes gestion des admins sont protégées

const USERNAME_RE = /^[a-zA-Z0-9_.\-]{3,60}$/;
const COLS = 'id, username, created_at';

usersRouter.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT ${COLS} FROM admin_users ORDER BY username`);
    res.json({ rows });
  } catch (e) { next(e); }
});

usersRouter.post('/', async (req, res, next) => {
  try {
    const username = String((req.body && req.body.username) || '').trim();
    const password = String((req.body && req.body.password) || '');
    if (!USERNAME_RE.test(username)) return res.status(400).json({ error: 'username: 3 à 60 caractères (lettres, chiffres, . _ -).' });
    if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'password: 8 caractères minimum.' });

    const [exists] = await pool.query('SELECT id FROM admin_users WHERE username = ?', [username]);
    if (exists.length) return res.status(409).json({ error: 'username_taken' });

    const [r] = await pool.query('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)', [username, hashPassword(password)]);
    const [rows] = await pool.query(`SELECT ${COLS} FROM admin_users WHERE id = ?`, [r.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

usersRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'id invalide' });

    const [rows] = await pool.query('SELECT id, username FROM admin_users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'introuvable' });

    // Interdire de se supprimer soi-même ou de supprimer le dernier compte
    const me = sessionUser(req);
    if (me && rows[0].username === me) return res.status(400).json({ error: 'cannot_delete_self' });
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM admin_users');
    if (total <= 1) return res.status(400).json({ error: 'last_admin' });

    await pool.query('DELETE FROM admin_users WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});
