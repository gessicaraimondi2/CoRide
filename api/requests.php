<?php
require __DIR__ . '/config.php';
start_session();
$action = $_GET['action'] ?? '';

try {
  switch ($action) {

    case 'create': // lo studente chiede un passaggio
      require_method('POST'); $u = require_login();
      $d = body();
      $tripId = (int)($d['trip_id'] ?? 0);
      $msg = trim($d['messaggio'] ?? '');
      if (strlen($msg) > 300) json_out(['errore' => 'Messaggio troppo lungo'], 422);
      $st = db()->prepare("SELECT t.driver_id, t.stato, t.data_partenza, " . SQL_POSTI_LIBERI . " AS liberi FROM trips t WHERE t.id=?");
      $st->execute([$tripId]);
      $t = $st->fetch();
      if (!$t || $t['stato'] !== 'attivo' || strtotime($t['data_partenza']) <= time())
        json_out(['errore' => 'Viaggio non disponibile'], 404);
      if ((int)$t['driver_id'] === (int)$u['id']) json_out(['errore' => 'Non puoi richiedere il tuo viaggio'], 422);
      if ((int)$t['liberi'] < 1) json_out(['errore' => 'Posti esauriti'], 409);
      try {
        db()->prepare('INSERT INTO requests (trip_id,passenger_id,messaggio) VALUES (?,?,?)')->execute([$tripId, $u['id'], $msg ?: null]);
      } catch (PDOException $e) {
        // richiesta già esistente: se era annullata/rifiutata la riapro, altrimenti errore
        $up = db()->prepare("UPDATE requests SET stato='in_attesa', messaggio=? WHERE trip_id=? AND passenger_id=? AND stato='annullata'");
        $up->execute([$msg ?: null, $tripId, $u['id']]);
        if (!$up->rowCount()) json_out(['errore' => 'Hai già inviato una richiesta per questo viaggio'], 409);
      }
      json_out(['ok' => true], 201);

    case 'mine': // richieste inviate dallo studente; contatto visibile solo se accettata
      require_method('GET'); $u = require_login();
      $st = db()->prepare("SELECT r.id,r.stato,r.messaggio,r.created_at,
          t.id AS trip_id,t.partenza,t.destinazione,t.data_partenza,t.contributo,t.stato AS stato_viaggio,
          d.id AS driver_id,d.nome AS driver_nome,d.cognome AS driver_cognome,
          IF(r.stato='accettata', d.email, NULL) AS driver_email
        FROM requests r JOIN trips t ON t.id=r.trip_id JOIN users d ON d.id=t.driver_id
        WHERE r.passenger_id=? ORDER BY t.data_partenza DESC");
      $st->execute([$u['id']]);
      json_out($st->fetchAll());

    case 'received': // richieste ricevute sui viaggi del conducente
      require_method('GET'); $u = require_login();
      $st = db()->prepare("SELECT r.id,r.stato,r.messaggio,r.created_at,
          t.id AS trip_id,t.partenza,t.destinazione,t.data_partenza,
          p.id AS passeggero_id,p.nome AS passeggero_nome,p.cognome AS passeggero_cognome
        FROM requests r JOIN trips t ON t.id=r.trip_id JOIN users p ON p.id=r.passenger_id
        WHERE t.driver_id=? AND r.stato<>'annullata' ORDER BY FIELD(r.stato,'in_attesa','accettata','rifiutata'), t.data_partenza");
      $st->execute([$u['id']]);
      json_out($st->fetchAll());

    case 'respond': // il conducente accetta o rifiuta
      require_method('POST'); $u = require_login();
      $d = body();
      $id = (int)($d['id'] ?? 0); $esito = $d['esito'] ?? '';
      if (!in_array($esito, ['accettata', 'rifiutata'], true)) json_out(['errore' => 'Esito non valido'], 422);
      $pdo = db();
      $pdo->beginTransaction();
      // FOR UPDATE sul viaggio: evita che due accettazioni simultanee superino i posti
      $st = $pdo->prepare("SELECT r.id, r.stato, t.id AS trip_id, t.posti_totali FROM requests r
        JOIN trips t ON t.id=r.trip_id WHERE r.id=? AND t.driver_id=? AND t.stato='attivo' FOR UPDATE");
      $st->execute([$id, $u['id']]);
      $r = $st->fetch();
      if (!$r || $r['stato'] !== 'in_attesa') { $pdo->rollBack(); json_out(['errore' => 'Richiesta non gestibile'], 404); }
      if ($esito === 'accettata') {
        $c = $pdo->prepare("SELECT COUNT(*) FROM requests WHERE trip_id=? AND stato='accettata'");
        $c->execute([$r['trip_id']]);
        if ((int)$c->fetchColumn() >= (int)$r['posti_totali']) { $pdo->rollBack(); json_out(['errore' => 'Posti esauriti'], 409); }
      }
      $pdo->prepare('UPDATE requests SET stato=? WHERE id=?')->execute([$esito, $id]);
      $pdo->commit();
      json_out(['ok' => true]);

    case 'cancel': // lo studente annulla la propria richiesta
      require_method('POST'); $u = require_login();
      $st = db()->prepare("UPDATE requests SET stato='annullata' WHERE id=? AND passenger_id=? AND stato IN ('in_attesa','accettata')");
      $st->execute([(int)(body()['id'] ?? 0), $u['id']]);
      if (!$st->rowCount()) json_out(['errore' => 'Richiesta non annullabile'], 404);
      json_out(['ok' => true]);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  if (db()->inTransaction()) db()->rollBack();
  json_out(['errore' => 'Errore del server'], 500);
}
