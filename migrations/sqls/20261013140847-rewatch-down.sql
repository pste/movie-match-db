-- Torna a imdb_id unico in assoluto. Fallisce, di proposito, se un film e'
-- stato visto e rimesso in lista (piu' righe con lo stesso imdb_id): quale
-- tenere e' una scelta da fare a mano, non da far fare a una migration.
DROP INDEX movies_imdb_id_idx;
-- **
DROP INDEX movies_imdb_id_to_watch_idx;
-- **
CREATE UNIQUE INDEX movies_imdb_id_idx ON movies (imdb_id);
