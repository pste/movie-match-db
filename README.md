# movie-match-db

Migrations dello schema PostgreSQL di movie-match, con db-migrate e file SQL.

È l'unico posto dove lo schema viene definito: `movie-match-api` usa le tabelle e basta.

## Setup

```bash
npm install
cp .env.dist .env      # e valorizzare PG_PASSWORD_LOCAL (e PG_PASSWORD_PROD)
./run-postgres.sh      # container postgres:17.6 con volume in private/pgdata
```

## Uso

```bash
# aiuto
node app.js

# creare una nuova migration (genera il .js + i due .sql)
node app.js -e local create <nome-migration>

# applicare tutte le migration pendenti
node app.js -e local up

# annullare l'ultima
node app.js -e local down
```

Il `.js` generato non si tocca: il lavoro sta tutto nei due `.sql`, `up` applica la modifica e
`down` la annulla.

Sul cluster si passa da un port-forward sulla porta locale **5433**: la 5432 è già occupata dal
Postgres di sviluppo (`run-postgres.sh`).

```bash
# in un secondo terminale, resta in primo piano
kubectl -n movie-match port-forward deployment/postgres 5433:5432

node app.js -e prod check   # quali migration mancano
node app.js -e prod up
```

L'ambiente `prod` di `database.json` usa le variabili `PG_*_PROD` di `.env` (porta 5433,
password = `PGPASSWORD` del secret `movie-match-pgcreds`); `local` usa le `PG_*_LOCAL`. Se nel
secret `PGDATABASE` o `PGUSER` non sono `moviematch`, vanno cambiati in `PG_DB_PROD` e
`PG_USER_PROD`.

## Convenzioni SQL

- chiave primaria `SERIAL PRIMARY KEY` chiamata `<tabella>_id`;
- **`timestamptz` sempre**, mai `timestamp` nudo;
- identificatori tra virgolette solo quando servono (`"name"`, `"year"`);
- separatore `-- **` tra le istruzioni;
- `ON DELETE CASCADE` da `picks` verso `movies`: cancellare un film porta via le sue estrazioni.

La tabella di servizio delle migration si chiama `migrate_table` (forzata in `app.js`).

## Schema

![Schema del database](schema.svg)

`schema.svg` si ridisegna con `npm run diagram` dopo aver applicato una migration (ambiente
`local`; per un altro `npm run diagram -- -e prod`). `schema-diagram.js` legge tabelle, view,
chiavi e indici dal catalogo del database e li passa a Graphviz, che va installato
(`sudo apt install graphviz`). L'SVG va committato insieme alla migration.

| Tabella | Contenuto |
|---|---|
| `users` | solo nomi, unici senza distinzione di maiuscole |
| `movies` | lista film; `user_id` = chi l'ha proposto (`ON DELETE RESTRICT`); `imdb_id` unico solo fra i da vedere (un film visto si può rimettere in lista come riga nuova); titolo, anno, locandina, regista e `genres` (array) presi da IMDb; note nostre; `watched` NULL = ancora da vedere (candidato all'estrazione) |
| `picks` | storico delle estrazioni |
| `sources` | le piattaforme streaming da mostrare sul film estratto: `provider_id` (id del provider IMDb), nome, accesa o spenta; l'API le carica alla prima richiesta e le tiene in memoria |
| `draw_candidates` (view) | candidati all'estrazione equa: film da vedere con `user_watched` (film già visti del suo utente) e `weight` = `1 / (1 + user_watched)`; i filtri di genere e utente li aggiunge l'API, perché una view non prende parametri |
