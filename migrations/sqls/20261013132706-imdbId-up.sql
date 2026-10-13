-- I film non si scrivono piu' a mano: si cercano su IMDb e se ne sceglie uno.
--
-- imdb_id ("tt0078748") e' l'identita' del film: unico, cosi' lo stesso film
-- non entra due volte in lista, e da' il link alla scheda IMDb. Da IMDb si
-- prendono titolo, anno, locandina e regista, salvati qui per non dipendere
-- da IMDb a ogni caricamento della lista.
--
-- NOT NULL senza default: la tabella era vuota quando la migration e' stata
-- scritta (nessun film inserito a mano da conservare).
ALTER TABLE movies
  ADD COLUMN imdb_id  varchar(12) NOT NULL,
  ADD COLUMN director varchar(200);  -- piu' registi separati da virgola
-- **
CREATE UNIQUE INDEX movies_imdb_id_idx ON movies (imdb_id);
