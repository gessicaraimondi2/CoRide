<?php
require __DIR__ . '/config.php';
start_session();
$action = $_GET['action'] ?? '';

// Colonne comuni: viaggio + conducente + valutazione + posti liberi
$SELECT = "t.id,t.partenza,t.destinazione,t.data_partenza,t.posti_totali,t.contributo,t.note,t.stato,
  " . SQL_POSTI_LIBERI . " AS posti_liberi,
  u.id AS driver_id, u.nome AS driver_nome, u.cognome AS driver_cognome,
  (SELECT ROUND(AVG(voto),1) FROM reviews v WHERE v.destinatario_id=u.id) AS driver_voto,
  (SELECT COUNT(*) FROM trips x WHERE x.driver_id=u.id AND x.stato NOT IN ('annullato','rimosso')) AS driver_viaggi";

try {
  switch ($action) {

    case 'search': // viaggi di altri studenti, con lo stato dell'eventuale richiesta già inviata
      require_method('GET'); $u = require_login();
      $sql = "SELECT $SELECT,
                (SELECT r.stato FROM requests r WHERE r.trip_id=t.id AND r.passenger_id=? AND r.stato<>'annullata') AS mia_richiesta
              FROM trips t JOIN users u ON u.id=t.driver_id
              WHERE t.stato='attivo' AND t.data_partenza > NOW() AND t.driver_id<>?";
      $p = [$u['id'], $u['id']];
      if (!empty($_GET['partenza']))     { $sql .= ' AND t.partenza LIKE ?';     $p[] = '%' . trim($_GET['partenza']) . '%'; }
      if (!empty($_GET['destinazione'])) { $sql .= ' AND t.destinazione LIKE ?'; $p[] = '%' . trim($_GET['destinazione']) . '%'; }
      if (!empty($_GET['data']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['data'])) {
        $sql .= ' AND DATE(t.data_partenza)=?'; $p[] = $_GET['data'];
      }
      $sql .= ' HAVING posti_liberi >= ? ORDER BY t.data_partenza LIMIT 50';
      $p[] = max(1, (int)($_GET['posti'] ?? 1));
      $st = db()->prepare($sql); $st->execute($p);
      json_out($st->fetchAll());

    case 'get':
      require_method('GET'); require_login();
      $st = db()->prepare("SELECT $SELECT FROM trips t JOIN users u ON u.id=t.driver_id WHERE t.id=?");
      $st->execute([(int)($_GET['id'] ?? 0)]);
      $t = $st->fetch();
      $t ? json_out($t) : json_out(['errore' => 'Viaggio non trovato'], 404);

    case 'mine': // viaggi pubblicati dall'utente, con conteggio richieste in attesa
      require_method('GET'); $u = require_login();
      $st = db()->prepare("SELECT $SELECT,
          (SELECT COUNT(*) FROM requests r WHERE r.trip_id=t.id AND r.stato='in_attesa') AS richieste_in_attesa
        FROM trips t JOIN users u ON u.id=t.driver_id WHERE t.driver_id=? ORDER BY t.data_partenza DESC");
      $st->execute([$u['id']]);
      json_out($st->fetchAll());

    case 'create':
      require_method('POST'); $u = require_login();
      $d = body();
      $partenza = trim($d['partenza'] ?? ''); $dest = trim($d['destinazione'] ?? '');
      $dt = DateTime::createFromFormat('Y-m-d H:i', trim(($d['data'] ?? '') . ' ' . ($d['ora'] ?? '')));
      $posti = (int)($d['posti'] ?? 0); $contributo = (float)($d['contributo'] ?? -1);
      $note = trim($d['note'] ?? '');
      $err = [];
      if ($partenza === '' || strlen($partenza) > 100) $err['partenza'] = 'Indica la partenza';
      if ($dest === '' || strlen($dest) > 100)         $err['destinazione'] = 'Indica la destinazione';
      if (!$dt || $dt <= new DateTime())               $err['data'] = 'Scegli data e ora future';
      if ($posti < 1 || $posti > 6)                    $err['posti'] = 'Posti da 1 a 6';
      if ($contributo < 0 || $contributo > 50)         $err['contributo'] = 'Contributo da 0 a 50 €';
      if (empty($d['conferma_spese']))                 $err['conferma_spese'] = 'Conferma che il contributo è solo condivisione delle spese';
      if (strlen($note) > 500)                         $err['note'] = 'Note troppo lunghe';
      if ($err) json_out(['errore' => 'Dati non validi', 'campi' => $err], 422);
      $st = db()->prepare('INSERT INTO trips (driver_id,partenza,destinazione,data_partenza,posti_totali,contributo,note) VALUES (?,?,?,?,?,?,?)');
      $st->execute([$u['id'], $partenza, $dest, $dt->format('Y-m-d H:i:s'), $posti, $contributo, $note ?: null]);
      json_out(['id' => (int)db()->lastInsertId()], 201);

    case 'cancel':
      require_method('POST'); $u = require_login();
      $id = (int)(body()['id'] ?? 0);
      $st = db()->prepare("UPDATE trips SET stato='annullato' WHERE id=? AND driver_id=? AND stato='attivo'");
      $st->execute([$id, $u['id']]);
      if (!$st->rowCount()) json_out(['errore' => 'Viaggio non annullabile'], 404);
      json_out(['ok' => true]);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  json_out(['errore' => 'Errore del server'], 500);
}
