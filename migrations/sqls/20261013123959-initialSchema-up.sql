-- Schema iniziale di movie-match.
--
-- Una lista sola, aperta a tutti: nessun login, nessuna stanza.

-- La lista dei film, inserita a mano.
-- watched NULL = ancora da vedere, quindi candidato all'estrazione.
CREATE TABLE movies (
  movie_id   SERIAL PRIMARY KEY,
  title      varchar(200) NOT NULL,
  "year"     smallint,
  genre      varchar(40),
  poster_url varchar(500),
  notes      varchar(500),
  created    timestamptz NOT NULL DEFAULT NOW(),
  watched    timestamptz
);
-- **
-- Storico delle estrazioni.
CREATE TABLE picks (
  pick_id  SERIAL PRIMARY KEY,
  movie_id integer NOT NULL REFERENCES movies ON DELETE CASCADE,
  picked   timestamptz NOT NULL DEFAULT NOW()
);
-- **
CREATE INDEX picks_picked_idx ON picks (picked DESC);
