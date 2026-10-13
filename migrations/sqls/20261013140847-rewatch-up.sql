-- Un film gia' visto si puo' rimettere in lista per rivederlo.
--
-- Non si "toglie il visto" alla riga esistente: quella resta com'e', perche'
-- e' la storia (pagina Visti) e conta nell'estrazione equa. Si aggiunge invece
-- una riga nuova, candidata, con chi lo ripropone adesso.
--
-- Quindi imdb_id non e' piu' unico in assoluto: e' unico solo fra i film
-- ancora da vedere. Lo stesso film non puo' essere candidato due volte, ma
-- puo' essere stato visto piu' volte.
DROP INDEX movies_imdb_id_idx;
-- **
CREATE UNIQUE INDEX movies_imdb_id_to_watch_idx ON movies (imdb_id) WHERE watched IS NULL;
-- **
-- Per la ricerca "questo film l'abbiamo gia' visto?", senza scorrere la tabella.
CREATE INDEX movies_imdb_id_idx ON movies (imdb_id);
