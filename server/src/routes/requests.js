import { Router } from 'express';
import { pool } from '../db.js';
import { requireAdmin } from '../middleware/session.js';
import { validateRequest, validateStatus } from '../middleware/validate.js';

export const requestsRouter = Router();

const COLS = 'id, type, subject, name, phone, email, languages, goal, level, slots, message, status, created_at, updated_at';

/* ---------------------------------------------------------------- public : création d'une demande */
requestsRouter.post('/', async (req, res, next) => {
  try {
    // Honeypot : les bots remplissent `website`, les humains ne le voient pas.
    if (str(req.body.website)) return res.status(201).json({ ok: true });

    const { data, error } = validateRequest(req.body);
    if (error) return res.status(400).json({ error });

    const ip = (req.ip || '').slice(0, 45) || null;
    const ua = String(req.get('user-agent') || '').slice(0, 255) || null;
    const [r] = await pool.query(
      `INSERT INTO requests (type, subject, name, phone, email, languages, goal, level, slots, message, ip, user_agent)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [data.type, data.subject, data.name, data.phone, data.email, data.languages, data.goal, data.level, data.slots, data.message, ip, ua],
    );
    res.status(201).json({ ok: true, id: r.insertId });
  } catch (e) { next(e); }
});

/* ---------------------------------------------------------------- admin : CRUD (x-api-key) */
requestsRouter.get('/', requireAdmin, async (req, res, next) => {
  try {
    const where = [], params = [];
    if (['trial', 'notify', 'quote', 'callback'].includes(req.query.type)) { where.push('type = ?'); params.push(req.query.type); }
    const status = validateStatus(req.query.status);
    if (status) { where.push('status = ?'); params.push(status); }
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const sql = `SELECT ${COLS} FROM requests${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT ? OFFSET ?`;
    const [rows] = await pool.query(sql, [...params, limit, (page - 1) * limit]);
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM requests${where.length ? ' WHERE ' + where.join(' AND ') : ''}`, params);
    res.json({ total, page, limit, rows });
  } catch (e) { next(e); }
});

requestsRouter.get('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'id invalide' });
    const [rows] = await pool.query(`SELECT ${COLS} FROM requests WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'introuvable' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

requestsRouter.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = validateStatus(req.body && req.body.status);
    if (!Number.isInteger(id) || id < 1 || !status) return res.status(400).json({ error: 'id ou status invalide' });
    const [r] = await pool.query('UPDATE requests SET status = ? WHERE id = ?', [status, id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'introuvable' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

requestsRouter.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'id invalide' });
    const [r] = await pool.query('DELETE FROM requests WHERE id = ?', [id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'introuvable' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

function str(v) { return typeof v === 'string' ? v.trim() : ''; }
