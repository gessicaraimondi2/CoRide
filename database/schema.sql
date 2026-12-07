CREATE DATABASE IF NOT EXISTS coride CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE coride;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(60) NOT NULL,
  cognome VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  ruolo ENUM('studente','gestore') NOT NULL DEFAULT 'studente',
  citta VARCHAR(80) NULL,
  sospeso TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE trips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  driver_id INT NOT NULL,
  partenza VARCHAR(100) NOT NULL,
  destinazione VARCHAR(100) NOT NULL,
  data_partenza DATETIME NOT NULL,
  posti_totali TINYINT UNSIGNED NOT NULL,
  contributo DECIMAL(5,2) NOT NULL DEFAULT 0,
  note VARCHAR(500) NULL,
  stato ENUM('attivo','annullato','concluso','rimosso') NOT NULL DEFAULT 'attivo',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ricerca (partenza, destinazione, data_partenza)
);

CREATE TABLE requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trip_id INT NOT NULL,
  passenger_id INT NOT NULL,
  stato ENUM('in_attesa','accettata','rifiutata','annullata') NOT NULL DEFAULT 'in_attesa',
  messaggio VARCHAR(300) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_richiesta (trip_id, passenger_id)
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  trip_id INT NOT NULL,
  autore_id INT NOT NULL,
  destinatario_id INT NOT NULL,
  voto TINYINT UNSIGNED NOT NULL CHECK (voto BETWEEN 1 AND 5),
  commento VARCHAR(300) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (autore_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (destinatario_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_recensione (trip_id, autore_id, destinatario_id)
);
