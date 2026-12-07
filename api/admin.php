<?php
// Area del gestore del servizio: statistiche e moderazione. Ogni azione richiede ruolo 'gestore'.
require __DIR__ . '/config.php';
start_session();
$action = $_GET['action'] ?? '';

try {
  $g = require_gestore();

  switch ($action) {

    case 'stats':
      require_method('GET');
      $one = fn(string $sql) => (int)db()->query($sql)->fetchColumn();
      json_out([
        'utenti'             => $one("SELECT COUNT(*) FROM users WHERE ruolo='studente'"),
        'utenti_sospesi'     => $one("SELECT COUNT(*) FROM users WHERE sospeso=1"),
        'viaggi_attivi'      => $one("SELECT COUNT(*) FROM trips WHERE stato='attivo' AND data_partenza > NOW()"),
        'viaggi_totali'      => $one("SELECT COUNT(*) FROM trips"),
        'richieste_attesa'   => $one("SELECT COUNT(*) FROM requests WHERE stato='in_attesa'"),
        'richieste_accettate'=> $one("SELECT COUNT(*) FROM requests WHERE stato='accettata'"),
        'tratte' => db()->query("SELECT partenza, destinazione, COUNT(*) AS viaggi FROM trips
                                 WHERE stato<>'rimosso' GROUP BY partenza, destinazione
                                 ORDER BY viaggi DESC, partenza LIMIT 5")->fetchAll(),
      ]);

    case 'users':
      require_method('GET');
      $sql = "SELECT u.id,u.nome,u.cognome,u.email,u.ruolo,u.sospeso,u.created_at,
                (SELECT COUNT(*) FROM trips t WHERE t.driver_id=u.id) AS viaggi,
                (SELECT COUNT(*) FROM requests r WHERE r.passenger_id=u.id) AS richieste
              FROM users u";
      $p = [];
      $q = trim($_GET['q'] ?? '');
      if ($q !== '') {
        $sql .= ' WHERE u.nome LIKE ? OR u.cognome LIKE ? OR u.email LIKE ?';
        $like = '%' . $q . '%'; $p = [$like, $like, $like];
      }
      $sql .= ' ORDER BY u.sospeso DESC, u.cognome, u.nome LIMIT 100';
      $st = db()->prepare($sql); $st->execute($p);
      json_out($st->fetchAll());

    case 'user_suspend': // sospende o riattiva un account
      require_method('POST');
      $d = body();
      $id = (int)($d['id'] ?? 0); $sospeso = !empty($d['sospeso']) ? 1 : 0;
      if ($id === (int)$g['id']) json_out(['errore' => 'Non puoi sospendere il tuo account'], 422);
      $pdo = db();
      $st = $pdo->prepare("SELECT ruolo FROM users WHERE id=?"); $st->execute([$id]);
      $target = $st->fetch();
      if (!$target) json_out(['errore' => 'Utente non trovato'], 404);
      if ($target['ruolo'] === 'gestore') json_out(['errore' => 'Non puoi sospendere un altro gestore'], 422);
      $pdo->beginTransaction();
      $pdo->prepare('UPDATE users SET sospeso=? WHERE id=?')->execute([$sospeso, $id]);
      if ($sospeso) { // i viaggi futuri attivi dell'utente sospeso vengono ritirati
        $pdo->prepare("UPDATE trips SET stato='rimosso' WHERE driver_id=? AND stato='attivo'")->execute([$id]);
      }
      $pdo->commit();
      json_out(['ok' => true]);

    case 'trips':
      require_method('GET');
      $sql = "SELECT t.id,t.partenza,t.destinazione,t.data_partenza,t.posti_totali,t.contributo,t.note,t.stato,
                " . SQL_POSTI_LIBERI . " AS posti_liberi,
                u.id AS driver_id,u.nome AS driver_nome,u.cognome AS driver_cognome,u.email AS driver_email
              FROM trips t JOIN users u ON u.id=t.driver_id";
      $p = [];
      $stato = $_GET['stato'] ?? '';
      if (in_array($stato, ['attivo', 'annullato', 'concluso', 'rimosso'], true)) { $sql .= ' WHERE t.stato=?'; $p[] = $stato; }
      $sql .= ' ORDER BY t.data_partenza DESC LIMIT 100';
      $st = db()->prepare($sql); $st->execute($p);
      json_out($st->fetchAll());

    case 'trip_remove': // moderazione: rimuove un viaggio attivo
      require_method('POST');
      $id = (int)(body()['id'] ?? 0);
      $st = db()->prepare("UPDATE trips SET stato='rimosso' WHERE id=? AND stato='attivo'");
      $st->execute([$id]);
      if (!$st->rowCount()) json_out(['errore' => 'Viaggio non rimovibile'], 404);
      json_out(['ok' => true]);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  if (db()->inTransaction()) db()->rollBack();
  json_out(['errore' => 'Errore del server'], 500);
}
