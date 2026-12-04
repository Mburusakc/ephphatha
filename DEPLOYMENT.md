# Déploiement sur cPanel — EPHPHATHA

Le projet a **deux parties** :

- le **front statique** (`dist/`, généré par `npm run build`)
- l'**API Node.js + dashboard admin** (`server/`, Express + MySQL)

## ⚠️ Prérequis à vérifier d'abord

cPanel ne peut héberger le Node que si ton offre inclut **« Setup Node.js App »**
(CloudLinux/Passenger) ou un accès **SSH/Terminal**. Vérifie dans ton cPanel :

- ✅ *Si tu vois « Setup Node.js App »* → scénario A (recommandé, tout sur un seul domaine)
- ❌ *Sinon* → le Node ne peut pas tourner en permanence ; prévois un VPS ou un
  hébergeur type Railway/Render pour l'API (scénario B)

---

## Scénario A — cPanel avec Node.js (idéal)

### 1. Base MySQL

1. cPanel → **MySQL® Databases** → crée une base (ex. `ephphatha`) + un utilisateur
   avec mot de passe fort → assigne tous les privilèges
2. cPanel → **phpMyAdmin** → sélectionne la base → onglet **Importer** →
   importe `server/db/schema.sql`

### 2. Application Node

1. cPanel → **Setup Node.js App** → *Create Application* :
   - Node.js version : **20.x ou 22.x**
   - Application mode : **Production**
   - Application root : `ephphatha-api` (hors `public_html`)
   - Application URL : **ton-domaine.com** (domaine principal, ou sous-domaine `api.`)
   - Application startup file : `src/index.js`
2. Dans le gestionnaire de l'app, onglet **Environment variables**, ajoute :

   ```
   NODE_ENV=production
   PORT=4000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=ton_user_cpanel
   DB_PASSWORD=mot_de_passe_fort
   DB_NAME=ton_user_ephphatha
   API_KEY=<colle une longue clé aléatoire>
   STATIC_DIR=../dist
   CORS_ORIGIN=
   ```

   `CORS_ORIGIN` reste **vide** si l'API et le front sont sur le même domaine.

3. **Upload des fichiers** : zippe `server/` **sans** `node_modules` ni `.env`,
   extrais dans le *Application root*. Le `package.json` doit être à la racine
   de ce dossier.
4. Dans l'app Node → *Run NPM Install* → `npm install --omit=dev`
5. **Crée le compte admin** : cPanel → *Terminal* (ou SSH) :

   ```bash
   cd ~/ephphatha-api && node scripts/create-admin.mjs admin <motdepasse-fort>
   ```

6. **Redémarre** l'app (bouton *Restart*).

### 3. Frontend

Le plus simple : l'API sert déjà `dist/` via `STATIC_DIR` → ton domaine affiche
`/prot2/` directement, `/api` et `/admin` fonctionnent en same-origin,
**aucun rebuild nécessaire**.

Si tu préfères un hébergement purement statique pour le front (ex. `public_html`),
rebuild en pointant vers l'API :

```bash
EPH_API_URL=https://api.ton-domaine.com/api npm run build
```

et dans les variables d'env de l'app Node :

```
CORS_ORIGIN=https://ton-domaine.com
```

### 4. HTTPS

cPanel → **SSL/TLS Status** → installe le certificat gratuit (AutoSSL / Let's Encrypt)
sur le domaine.

---

## Scénario B — Pas de Node.js dans cPanel

Deux options :

- **Hébergeur API externe** : déploie `server/` sur Railway / Render / Fly.io
  (MySQL managé ou le tien), puis rebuild le front :

  ```bash
  EPH_API_URL=https://ton-api.up.railway.app/api npm run build
  ```

  et mets `CORS_ORIGIN=https://ton-domaine.com` côté API.

- **Upgrade d'hébergement** : passe à un VPS (Hostinger VPS, etc.) où tu
  contrôles Node + MySQL.

---

## Déploiement multi-sous-domaines (recommandé)

| Sous-domaine | Contenu | Comment |
|---|---|---|
| `domaine.com` | site prot2 (statique) | docroot `public_html` → upload du **contenu** de `dist/prot2/` |
| `api.domaine.com` | app Node (API) | Setup Node.js App → upload `ephphatha-api.zip` + `npm install` |
| `admin.domaine.com` | dashboard | docroot statique → upload du contenu de `server/admin/` |

### Variables d'env de l'app Node (api.domaine.com)

```
NODE_ENV=production
DB_HOST=localhost
DB_PORT=3306
DB_USER=...
DB_PASSWORD=...
DB_NAME=...
API_KEY=...
STATIC_DIR=          (vide : le front est ailleurs)
CORS_ORIGIN=https://domaine.com,https://admin.domaine.com
```

### Front (domaine.com)

Rebuild en pointant vers l'API :

```bash
EPH_API_URL=https://api.domaine.com/api npm run build
```

puis upload le contenu de `dist/prot2/` dans `public_html`.

### Admin (admin.domaine.com)

Upload `server/admin/` (index.html, app.js, admin.css) dans le docroot du
sous-domaine, puis **édite une ligne** dans `index.html` :

```html
<script>window.EPH_API_BASE = 'https://api.domaine.com/api';</script>
```

Le cookie de session passe en cross-sous-domaine (`credentials: 'include'` +
`CORS credentials`), SameSite=Strict reste valide car même site (`domaine.com`).

## Référence rapide — URLs en production

| Quoi | URL |
|---|---|
| Site | `https://ton-domaine.com/prot2/` (ou `/` si STATIC_DIR sert dist en racine) |
| API santé | `https://ton-domaine.com/api/health` |
| Dashboard admin | `https://ton-domaine.com/admin/` |
| API demandes (admin) | `https://ton-domaine.com/api/requests` (header `x-api-key`) |

## Commandes utiles

```bash
# Créer / réinitialiser un compte admin
cd server && npm run admin:create -- <username> <password>

# Rebuild du front avec l'API de production
EPH_API_URL=/api npm run build          # même domaine
EPH_API_URL=https://api.domaine.com/api npm run build   # API externe
```
