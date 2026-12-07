# CoRide universitario

## Avvio (XAMPP)
1. Copia la cartella `coride` in `htdocs`.
2. phpMyAdmin → importa `database/schema.sql`.
   - (solo se avevi già creato il DB con la versione precedente: importa anche `database/migrazione_gestore.sql`)
3. `php database/seed.php` (crea gestore e due studenti di prova).
4. Apri `http://localhost/coride/public/`.

## Struttura
- `api/`      endpoint PHP che rispondono in JSON
- `database/` schema SQL e dati di prova
- `public/`   front-end (Vue + Tailwind)

## Gestore
Login con `laura@studio.unibo.it` / `password123`: compare la voce **Gestione** (panoramica, utenti con sospensione/riattivazione, viaggi con rimozione). Gli endpoint `api/admin.php` rispondono 403 a chi non è gestore.

## Profilo pubblico
Dal nome del conducente (ricerca, «Le mie richieste») o del passeggero (richieste ricevute) si apre il profilo con valutazione media, viaggi pubblicati e recensioni (`api/users.php?action=profile`). Non mostra email né contatti.

## Documenti di consegna
- `GENAI.md` — uso di strumenti GenAI (da completare con i prompt del gruppo)
- Relazione di design e mockup: inserirli nella cartella di consegna (es. `docs/`)
