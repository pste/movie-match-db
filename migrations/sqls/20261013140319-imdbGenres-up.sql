-- I generi vengono da IMDb, come titolo, anno, locandina e regista: un film ne
-- ha di solito da uno a tre ("Horror", "Fantascienza"), quindi un array al
-- posto della vecchia colonna genre, che era un campo nostro e dalla UI non
-- si modificava piu'.
--
-- Il genere scritto a mano, se c'e', diventa il primo elemento dell'array: non
-- si perde. I film gia' in lista prendono i generi IMDb con lo script
-- di movie-match-api (npm run backfill-genres).
ALTER TABLE movies ADD COLUMN genres varchar(40)[] NOT NULL DEFAULT '{}';
-- **
UPDATE movies SET genres = ARRAY[genre] WHERE genre IS NOT NULL;
-- **
ALTER TABLE movies DROP COLUMN genre;
