<?php
require __DIR__ . '/config.php';
start_session();

$action = $_GET['action'] ?? '';

try {
  switch ($action) {
    case 'register':
      $d = body();
      $nome = trim($d['nome'] ?? ''); $cognome = trim($d['cognome'] ?? '');
      $email = strtolower(trim($d['email'] ?? '')); $pwd = $d['password'] ?? '';
      if ($nome === '' || $cognome === '') json_out(['errore' => 'Nome e cognome obbligatori'], 422);
      if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['errore' => 'Email non valida'], 422);
      $dominio = substr(strrchr($email, '@'), 1);
      if (!in_array($dominio, EMAIL_DOMAINS, true)) json_out(['errore' => 'Usa la tua email istituzionale'], 422);
      if (strlen($pwd) < 8) json_out(['errore' => 'La password deve avere almeno 8 caratteri'], 422);
      $st = db()->prepare('INSERT INTO users (nome,cognome,email,password_hash) VALUES (?,?,?,?)');
      try { $st->execute([$nome, $cognome, $email, password_hash($pwd, PASSWORD_DEFAULT)]); }
      catch (PDOException $e) { json_out(['errore' => 'Email già registrata'], 409); }
      session_regenerate_id(true);
      $_SESSION['uid'] = (int)db()->lastInsertId();
      json_out(current_user(), 201);

    case 'login':
      $d = body();
      $st = db()->prepare('SELECT id,password_hash,sospeso FROM users WHERE email=?');
      $st->execute([strtolower(trim($d['email'] ?? ''))]);
      $u = $st->fetch();
      if (!$u || !password_verify($d['password'] ?? '', $u['password_hash']))
        json_out(['errore' => 'Credenziali non corrette'], 401);
      if ((int)$u['sospeso'] === 1) json_out(['errore' => 'Account sospeso dal gestore del servizio'], 403);
      session_regenerate_id(true);
      $_SESSION['uid'] = (int)$u['id'];
      json_out(current_user());

    case 'logout':
      $_SESSION = [];
      session_destroy();
      json_out(['ok' => true]);

    case 'me':
      json_out(current_user() ?? ['errore' => 'Non autenticato'], current_user() ? 200 : 401);

    default:
      json_out(['errore' => 'Azione non valida'], 400);
  }
} catch (Throwable $e) {
  error_log('[coride] ' . $e->getMessage());
  json_out(['errore' => 'Errore del server'], 500);
}
