-- Texto que explica al alumno qué incluye cada nivel de un modo. El del nivel 1
-- va en el modo; los de los niveles 2 y 3, en "nivells" ({ ..., "descripcio" }).
ALTER TABLE modos ADD COLUMN descripcio TEXT;

-- Tema de una pregunta de banco (1, 2, 3...): un nivel puede limitarse a unos
-- temas con el parámetro "temes" de su tipo de ejercicio. Vacío = sin tema.
ALTER TABLE preguntas ADD COLUMN tema SMALLINT CHECK (tema BETWEEN 1 AND 99);
