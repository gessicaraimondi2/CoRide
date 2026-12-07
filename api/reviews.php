<?php
// Recensioni reciproche conducente <-> passeggero, possibili solo dopo la partenza del viaggio.
require __DIR__ . '/config.php';
start_session();
$action = $_GET['action'] ?? '';

// Viaggi "recensibili": non annullati/rimossi e già partiti
const SQL_VIAGGIO_CONCLUSO = "t.stato IN ('attivo','concluso') AND t.data_partenza < NOW()";

try {
  switch ($action) {

    case 'pending': // recensioni che l'utente può ancora scrivere
      require_method('GET'); $u = require_login();
      $st = db()->prepare("
        SELECT t.id AS trip_id,t.partenza,t.destinazione,t.data_partenza,
               d.id AS destinatario_id, CONCAT(d.nome,' ',d.cognome) AS destinatario, 'conducente' AS ruolo_destinatario
        FROM requests r JOIN trips t ON t.id=r.trip_id JOIN users d ON d.id=t.driver_id
        WHERE r.passenger_id=:u1 AND r.stato='accettata' AND " . SQL_VIAGGIO_CONCLUSO . "
          AND NOT EXISTS (SELECT 1 FROM reviews v WHERE v.trip_id=t.id AND v.autore_id=:u2 AND v.destinatario_id=d.id)
        UNION ALL
        SELECT t.id,t.partenza,t.destinazione,t.data_partenza,
               p.id, CONCAT(p.nome,' ',p.cognome), 'passeggero'
        FROM trips t JOIN requests r ON r.trip_id=t.id AND r.stato='accettata' JOIN users p ON p.id=r.passenger_id
        WHERE t.driver_id=:u3 AND " . SQL_VIAGGIO_CONCLUSO . "
          AND NOT EXISTS (SELECT 1 FROM reviews v WHERE v.trip_id=t.id AND v.autore_id=:u4 AND v.destinatario_id=p.id)
        ORDER BY data_partenza DESC");
      $st->execute(['u1' => $u['id'], 'u2' => $u['id'], 'u3' => $u['id'], 'u4' => $u['id']]);
      json_out($st->fetchAll());

    case 'received': // recensioni ricevute dall'utente + media
      require_method('GET'); $u = require_login();
      $st = db()->prepare("SELECT v.voto,v.commento,v.created_at,t.partenza,t.destinazione,
          CONCAT(a.nome,' ',LEFT(a.cognome,1),'.') AS autore
        FROM reviews v JOIN trips t ON t.id=v.trip_id JOIN users a ON a.id=v.autore_id
        WHERE v.destinatario_id=? ORDER BY v.created_at DESC LIMIT 50");
      $st->execute([$u['id']]);
      $rows = $st->fetchAll();
      $media = $rows ? round(array_sum(array_column($rows, 'voto')) / count($rows), 1) : null;
      json_out(['media' => $media, 'recensioni' => $rows]);

    case 'create':
      require_method('POST'); $u = require_login();
      $d = body();
      $tripId = (int)($d['trip_id'] ?? 0); $dest = (int)($d['destinatario_id'] ?? 0);
      $voto = (int)($d['voto'] ?? 0); $commento = trim($d['commento'] ?? '');
      if ($voto < 1 || $voto > 5) json_out(['errore' => 'Scegli un voto da 1 a 5'], 422);
      if (strlen($commento) > 300) json_out(['errore' => 'Commento troppo lungo (max 300 caratteri)'], 422);
      // Autore e destinatario devono essere conducente e passeggero accettato dello stesso viaggio
      $st = db()->prepare("SELECT 1 FROM trips t WHERE t.id=:t AND " . SQL_VIAGGIO_CONCLUSO . " AND (
          (t.driver_id=:dest1 AND EXISTS (SELECT 1 FROM requests r WHERE r.trip_id=t.id AND r.passenger_id=:a1 AND r.stato='accettata'))
          OR (t.driver_id=:a2 AND EXISTS (SELECT 1 FROM requests r WHERE r.trip_id=t.id AND r.passenger_id=:dest2 AND r.stato='accettata')))");
      $st->execute(['t' => $tripId, 'a1' => $u['id'], 'a2' => $u['id'], 'dest1' => $dest, 'dest2' => $dest]);
      if (!$st->fetchColumn()) json_out(['errore' => 'Non puoi recensire questa persona per questo viaggio'], 403);
      try {
        db()->prepare('INSERT INTO reviews (trip_id,autore_id,destinatario_id,voto,commento) VALUES (?,?,?,?,?)')
          ->execute([$tripId, $u['id'], $dest, $voto, $commento ?: null]);
      } catch (PDOException $e) {
        json_out(['errore' => 'Hai già lasciato una recensione per questo viaggio'], 409);
      }
      json_out(['ok' => true], 201);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  json_out(['errore' => 'Errore del server'], 500);
}
