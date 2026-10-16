-- I candidati all'estrazione equa, con il peso del loro utente: la stessa
-- base per l'estrazione e per le probabilita' mostrate nella UI, cosi'
-- quello che si vede e' esattamente quello che succede.
--
-- Una riga per ogni film ancora da vedere. user_watched = film di quell'utente
-- gia' visti (i film senza utente, nati prima degli utenti, fanno un gruppo a
-- se'); weight = 1 / (1 + user_watched): chi ha avuto meno film scelti ha piu'
-- probabilita' di uscire. Il peso e' dell'utente, non del film: proporre
-- dieci film non aumenta le probabilita' di essere scelti.
--
-- I filtri dell'estrazione (genere, utente) non stanno qui, perche' una view
-- non prende parametri: li applica l'API nella WHERE. Il peso non ne dipende.
CREATE VIEW draw_candidates AS
SELECT m.movie_id,
       m.user_id,
       m.genres,
       coalesce(w.watched, 0) AS user_watched,
       (1.0 / (1 + coalesce(w.watched, 0)))::float8 AS weight
FROM movies m
LEFT JOIN (
    SELECT user_id, count(*)::int AS watched
    FROM movies
    WHERE watched IS NOT NULL
    GROUP BY user_id
) w ON w.user_id IS NOT DISTINCT FROM m.user_id
WHERE m.watched IS NULL;
