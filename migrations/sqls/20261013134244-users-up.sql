-- Utenti: solo nomi ("Stefano", "Simone"), nessun login. Ogni film candidato
-- e' proposto da un utente, e l'estrazione pesa gli utenti in base a quanti
-- loro film sono gia' stati visti, per essere equa.
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  "name"  varchar(40) NOT NULL,
  created timestamptz NOT NULL DEFAULT NOW()
);
-- **
-- "Stefano" e "stefano" sono la stessa persona.
CREATE UNIQUE INDEX users_name_idx ON users (lower("name"));
-- **
-- Chi ha proposto il film. Nullable: i film inseriti prima di questa
-- migration non hanno un utente, e si assegnano dalla UI.
-- ON DELETE RESTRICT: un utente con dei film non si cancella, perche' quei
-- film fanno parte del conteggio che rende equa l'estrazione.
ALTER TABLE movies ADD COLUMN user_id integer REFERENCES users ON DELETE RESTRICT;
-- **
CREATE INDEX movies_user_idx ON movies (user_id);
