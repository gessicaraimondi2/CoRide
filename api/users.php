<?php
// Profilo pubblico di uno studente: reputazione e storico, senza dati di contatto.
require __DIR__ . '/config.php';
start_session();
$action = $_GET['action'] ?? '';

try {
  switch ($action) {

    case 'profile':
      require_method('GET'); require_login();
      $id = (int)($_GET['id'] ?? 0);
      $st = db()->prepare('SELECT id,nome,cognome,created_at FROM users WHERE id=? AND sospeso=0');
      $st->execute([$id]);
      $u = $st->fetch();
      if (!$u) json_out(['errore' => 'Profilo non trovato'], 404);

      $st = db()->prepare('SELECT ROUND(AVG(voto),1) AS media, COUNT(*) AS totale FROM reviews WHERE destinatario_id=?');
      $st->execute([$id]);
      $agg = $st->fetch();

      $st = db()->prepare("SELECT COUNT(*) FROM trips WHERE driver_id=? AND stato IN ('attivo','concluso')");
      $st->execute([$id]);
      $viaggi = (int)$st->fetchColumn();

      $st = db()->prepare("SELECT v.voto,v.commento,v.created_at,t.partenza,t.destinazione,
          CONCAT(a.nome,' ',LEFT(a.cognome,1),'.') AS autore
        FROM reviews v JOIN trips t ON t.id=v.trip_id JOIN users a ON a.id=v.autore_id
        WHERE v.destinatario_id=? ORDER BY v.created_at DESC LIMIT 20");
      $st->execute([$id]);

      json_out([
        'id' => (int)$u['id'], 'nome' => $u['nome'], 'cognome' => $u['cognome'],
        'iscritto_dal' => $u['created_at'],
        'media' => $agg['media'] !== null ? (float)$agg['media'] : null,
        'recensioni_totali' => (int)$agg['totale'],
        'viaggi_pubblicati' => $viaggi,
        'recensioni' => $st->fetchAll(),
      ]);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  json_out(['errore' => 'Errore del server'], 500);
}
