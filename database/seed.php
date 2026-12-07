<?php
// Esegui una volta da terminale: php database/seed.php
require __DIR__ . '/../api/config.php';
$utenti = [
  ['Laura', 'Gestore', 'laura@studio.unibo.it', 'gestore', 'Bologna'],
  ['Marco', 'Rossi',   'marco@studio.unibo.it', 'studente', 'Bologna'],
  ['Giulia','Bianchi', 'giulia@studio.unibo.it','studente', 'Bologna'],
];
$st = db()->prepare('INSERT IGNORE INTO users (nome,cognome,email,password_hash,ruolo,citta) VALUES (?,?,?,?,?,?)');
foreach ($utenti as [$n,$c,$e,$r,$ci]) {
  $st->execute([$n,$c,$e,password_hash('password123', PASSWORD_DEFAULT),$r,$ci]);
}
echo "Seed completato (password di test: password123)\n";

// Dati di prova per le recensioni: un viaggio già partito, Marco conducente, Giulia passeggera accettata
$pdo = db();
if (!(int)$pdo->query("SELECT COUNT(*) FROM trips")->fetchColumn()) {
  $id = fn($e) => (int)$pdo->query("SELECT id FROM users WHERE email='$e'")->fetchColumn();
  $pdo->prepare("INSERT INTO trips (driver_id,partenza,destinazione,data_partenza,posti_totali,contributo) VALUES (?,?,?,?,?,?)")
      ->execute([$id('marco@studio.unibo.it'), 'Bologna', 'Cesena', date('Y-m-d H:i:s', strtotime('-2 days')), 3, 4.00]);
  $t = (int)$pdo->lastInsertId();
  $pdo->prepare("INSERT INTO requests (trip_id,passenger_id,stato) VALUES (?,?, 'accettata')")->execute([$t, $id('giulia@studio.unibo.it')]);
  echo "Viaggio di prova passato creato (Marco -> Giulia): prova le recensioni\n";
}
