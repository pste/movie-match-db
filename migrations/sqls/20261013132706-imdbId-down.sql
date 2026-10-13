DROP INDEX movies_imdb_id_idx;
-- **
ALTER TABLE movies
  DROP COLUMN imdb_id,
  DROP COLUMN director;
