import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { pool, ping } from './db.js';
import { requestsRouter } from './routes/requests.js';
import { adminRouter } from './routes/admin.js';
import { usersRouter } from './routes/users.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.set('trust proxy', 1);                       // derrière un reverse proxy (nginx, hosting…)
// Le front est 100 % statique avec JS/CSS inline : script-src doit autoriser 'unsafe-inline'
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'script-src': ["'self'", "'unsafe-inline'"],
    },
  },
}));
app.use(cors({ origin: config.corsOrigin, credentials: true }));   // same-origin par défaut ; credentials pour les sous-domaines
app.use(express.json({ limit: '10kb' }));

// Rate limiting global + limite stricte sur les soumissions publiques
app.use('/api/', rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests' },
}));
app.use('/api/requests', rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.submitMax,
  skip: (req) => req.method !== 'POST',      // la limite stricte ne vise que les soumissions publiques
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests' },
}));

app.get('/api/health', async (_req, res) => {
  try {
    await ping();
    res.json({ ok: true, db: 'up' });
  } catch {
    res.status(503).json({ ok: false, db: 'down' });
  }
});

app.use('/api/requests', requestsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/admin/users', usersRouter);

// Dashboard admin (page de connexion + interface) — les données restent protégées par session
app.use('/admin', express.static(path.join(here, '..', 'admin')));

// Optionnel : servir le front statique (dist/) depuis le même port
if (config.staticDir) {
  const dir = path.resolve(here, '..', config.staticDir);
  app.use(express.static(dir));
  app.get('/', (_req, res) => res.redirect('/prot2/'));
}

// 404 API + gestionnaire d'erreurs (jamais de stack trace exposée)
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'bad_request' });
  }
  console.error('[api]', err.message);
  res.status(500).json({ error: 'internal' });
});

const server = app.listen(config.port, () => {
  console.log(`EPHPHATHA API → http://localhost:${config.port}/api  (${config.nodeEnv})`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => server.close(() => pool.end().finally(() => process.exit(0))));
}
