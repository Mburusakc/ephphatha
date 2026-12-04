// Crée ou réinitialise un compte admin :
//   node scripts/create-admin.mjs <username> <password>
// Le mot de passe doit faire 8 caractères minimum. Il est hashé (scrypt) avant stockage.
import { pool } from '../src/db.js';
import { hashPassword } from '../src/passwords.js';

const [username, password] = process.argv.slice(2);

if (!username || !password || password.length < 8) {
  console.error('Usage : node scripts/create-admin.mjs <username> <password>   (mot de passe ≥ 8 caractères)');
  process.exit(1);
}

try {
  await pool.query(
    'INSERT INTO admin_users (username, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)',
    [username, hashPassword(password)],
  );
  console.log(`Compte admin « ${username} » prêt.`);
} finally {
  await pool.end();
}
