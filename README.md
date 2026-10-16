# movie-match-db

Migrations dello schema PostgreSQL di movie-match, con db-migrate e file SQL.

È l'unico posto dove lo schema viene definito: `movie-match-api` usa le tabelle e basta.

## Setup

```bash
npm install
cp .env.dist .env      # e valorizzare PG_PASSWORD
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

# porta e password del secret movie-match-pgcreds sulla riga di comando
PG_PORT=5433 PG_PASSWORD='<PGPASSWORD del secret>' node app.js -e local up
```

Le variabili passate così vincono su quelle di `.env` (dotenv non sovrascrive quelle già
impostate), quindi `.env` resta puntato al Postgres di sviluppo e non si rischia di lanciare
per sbaglio una migration sul cluster. Se nel secret `PGDATABASE` o `PGUSER` non sono
`moviematch`, vanno passati allo stesso modo (`PG_DB=…`, `PG_USER=…`).

## Convenzioni SQL

- chiave primaria `SERIAL PRIMARY KEY` chiamata `<tabella>_id`;
- **`timestamptz` sempre**, mai `timestamp` nudo;
- identificatori tra virgolette solo quando servono (`"name"`, `"year"`);
- separatore `-- **` tra le istruzioni;
- `ON DELETE CASCADE` da `picks` verso `movies`: cancellare un film porta via le sue estrazioni.

La tabella di servizio delle migration si chiama `migrate_table` (forzata in `app.js`).

## Schema

![Schema del database](schema.svg)

`schema.svg` si ridisegna da solo alla fine di ogni `up`/`down`/`reset` (non con
`--dry-run`): `schema-diagram.js` legge tabelle, chiavi e indici dal catalogo del database su
cui si è appena lanciata la migration e li passa a Graphviz, che va installato
(`sudo apt install graphviz`). Se il disegno fallisce la migration resta valida, compare solo
un avviso. A mano: `npm run diagram`. L'SVG va committato insieme alla migration.

| Tabella | Contenuto |
|---|---|
| `users` | solo nomi, unici senza distinzione di maiuscole |
| `movies` | lista film; `user_id` = chi l'ha proposto (`ON DELETE RESTRICT`); `imdb_id` unico solo fra i da vedere (un film visto si può rimettere in lista come riga nuova); titolo, anno, locandina, regista e `genres` (array) presi da IMDb; note nostre; `watched` NULL = ancora da vedere (candidato all'estrazione) |
| `picks` | storico delle estrazioni |
| `draw_candidates` (view) | candidati all'estrazione equa: film da vedere con `user_watched` (film già visti del suo utente) e `weight` = `1 / (1 + user_watched)`; i filtri di genere e utente li aggiunge l'API, perché una view non prende parametri |
