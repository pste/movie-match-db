-- Le fonti: le piattaforme streaming da mostrare sul film estratto, accese o
-- spente dalla pagina Sources. L'API le carica alla prima richiesta e le
-- tiene in memoria: dopo una modifica fatta a mano qui va riavviata.
--
-- provider_id e' l'id del provider IMDb. Prime Video "incluso con Prime" ha il
-- suffisso .PRIME: senza e' il noleggio. Crunchyroll IMDb lo conosce solo come
-- canale di Prime Video: il link porta alla pagina Prime Video del film.
CREATE TABLE sources (
  source_id   SERIAL PRIMARY KEY,
  provider_id varchar(100) NOT NULL UNIQUE,
  "name"      varchar(40) NOT NULL UNIQUE,
  enabled     boolean NOT NULL DEFAULT true
);
-- **
INSERT INTO sources (provider_id, "name") VALUES
  ('amzn1.imdb.w2w.provider.netflix', 'Netflix'),
  ('amzn1.imdb.w2w.provider.disneyplus', 'Disney+'),
  ('amzn1.imdb.w2w.provider.prime_video.PRIME', 'Prime Video'),
  ('amzn1.imdb.w2w.provider.prime_video.crunchyroll', 'Crunchyroll'),
  ('amzn1.imdb.w2w.provider.hbo_max', 'HBO Max');
