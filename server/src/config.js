import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// .env est toujours cherché dans server/, peu importe le dossier de lancement
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name} (voir server/.env.example)`);
  return v;
}

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',   // peut être vide (XAMPP root)
    database: required('DB_NAME'),
    connectionLimit: 10,
  },

  apiKey: required('API_KEY'),
  //_origines CORS séparées par des virgules : ex. "https://domaine.com,https://admin.domaine.com"
  corsOrigin: (() => {
    const list = String(process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
    return list.length ? (list.length === 1 ? list[0] : list) : false;   // false = same-origin uniquement
  })(),
  staticDir: process.env.STATIC_DIR || '',

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    max: Number(process.env.RATE_LIMIT_MAX || 300),
    submitMax: Number(process.env.SUBMIT_RATE_LIMIT_MAX || 10),
  },
};
