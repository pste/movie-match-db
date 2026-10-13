-- Torna a un genere solo: si tiene il primo.
ALTER TABLE movies ADD COLUMN genre varchar(40);
-- **
UPDATE movies SET genre = genres[1];
-- **
ALTER TABLE movies DROP COLUMN genres;
