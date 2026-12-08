-- "Desfés" del historial (consola, fase C2c): deshacer un cambio queda
-- también en el historial, con la acción "desfa" y el cambio que deshace.
ALTER TABLE canvis DROP CONSTRAINT canvis_accio_check;
ALTER TABLE canvis ADD CONSTRAINT canvis_accio_check CHECK (accio IN ('crea', 'edita', 'borra', 'importa', 'desfa'));
ALTER TABLE canvis ADD COLUMN desfa BIGINT REFERENCES canvis(id);
CREATE UNIQUE INDEX canvis_desfa_idx ON canvis (desfa) WHERE desfa IS NOT NULL;
