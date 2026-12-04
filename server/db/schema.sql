-- EPHPHATHA — schéma de la base
-- Une ligne = une demande envoyée depuis le site (essai gratuit, notification de lancement,
-- demande de proposition, ou callback générique).

CREATE DATABASE IF NOT EXISTS ephphatha
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ephphatha;

CREATE TABLE IF NOT EXISTS requests (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  type        ENUM('trial','notify','quote','callback') NOT NULL DEFAULT 'trial',
  subject     VARCHAR(190) NULL,               -- ex. "Intérêt : Mentorship & Coaching", "Langue : Lingala"
  name        VARCHAR(120) NOT NULL,
  phone       VARCHAR(32)  NOT NULL,
  email       VARCHAR(190) NULL,
  languages   JSON NULL,                      -- ["Français","Anglais"]
  goal        VARCHAR(60)  NULL,
  level       VARCHAR(60)  NULL,
  slots       JSON NULL,                      -- ["Matin","Soir"]
  message     TEXT NULL,                      -- champ libre éventuel
  status      ENUM('new','contacted','closed') NOT NULL DEFAULT 'new',
  ip          VARCHAR(45) NULL,               -- pour modération / détection d'abus
  user_agent  VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_type (type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comptes administrateurs du dashboard (/admin). Le mot de passe est hashé (scrypt), jamais en clair.
CREATE TABLE IF NOT EXISTS admin_users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,          -- format "sel:hash" (scrypt)
  token_version INT UNSIGNED NOT NULL DEFAULT 0, -- incrémenté au logout : invalide les sessions existantes
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
