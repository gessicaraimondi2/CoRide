<?php
declare(strict_types=1);

const DB_HOST = 'localhost';
const DB_NAME = 'coride';
const DB_USER = 'root';
const DB_PASS = '';
const EMAIL_DOMAINS = ['studio.unibo.it', 'unibo.it'];

function db(): PDO {
  static $pdo = null;
  if ($pdo === null) {
    $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
  }
  return $pdo;
}

function start_session(): void {
  if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_start();
  }
}

function json_out($data, int $code = 200): never {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

function body(): array {
  $raw = file_get_contents('php://input');
  $d = json_decode($raw ?: '[]', true);
  return is_array($d) ? $d : [];
}

function current_user(): ?array {
  start_session();
  if (empty($_SESSION['uid'])) return null;
  $st = db()->prepare('SELECT id,nome,cognome,email,ruolo,citta FROM users WHERE id=? AND sospeso=0');
  $st->execute([$_SESSION['uid']]);
  return $st->fetch() ?: null;
}

function require_login(): array {
  $u = current_user();
  if (!$u) json_out(['errore' => 'Accesso richiesto'], 401);
  chiudi_viaggi_scaduti();
  return $u;
}

// I viaggi già partiti passano a 'concluso'; le richieste rimaste in attesa vengono annullate
// (il conducente non può più rispondere). Chiamata a ogni richiesta autenticata: se non c'è
// nulla da aggiornare costa una UPDATE vuota.
function chiudi_viaggi_scaduti(): void {
  $pdo = db();
  $pdo->exec("UPDATE requests r JOIN trips t ON t.id=r.trip_id
              SET r.stato='annullata'
              WHERE r.stato='in_attesa' AND t.stato='attivo' AND t.data_partenza < NOW()");
  $pdo->exec("UPDATE trips SET stato='concluso' WHERE stato='attivo' AND data_partenza < NOW()");
}

function require_gestore(): array {
  $u = require_login();
  if ($u['ruolo'] !== 'gestore') json_out(['errore' => 'Non autorizzato'], 403);
  return $u;
}

function require_method(string $m): void {
  if ($_SERVER['REQUEST_METHOD'] !== $m) json_out(['errore' => 'Metodo non consentito'], 405);
}

// Frammento SQL riutilizzato: posti ancora liberi di un viaggio (alias t)
const SQL_POSTI_LIBERI = "(t.posti_totali - (SELECT COUNT(*) FROM requests r WHERE r.trip_id=t.id AND r.stato='accettata'))";
