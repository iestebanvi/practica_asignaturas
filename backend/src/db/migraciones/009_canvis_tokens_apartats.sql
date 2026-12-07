-- Nombre de los apartados de un banco: las preguntas llevan el número
-- (preguntas.tema) y aquí está su nombre: [{ "num": 3, "nom": "Ruta de la Seda" }].
ALTER TABLE bancos ADD COLUMN apartats JSONB NOT NULL DEFAULT '[]';

-- Historial de cambios del contenido (consola y agentes por MCP). "abans" y
-- "despres" son la fila entera antes y después (null al crear / al borrar).
-- banco_id: el banco de la pregunta (o el propio banco), para ver el historial
-- de un tema junto con el de sus preguntas.
CREATE TABLE canvis (
  id BIGSERIAL PRIMARY KEY,
  quan TIMESTAMPTZ NOT NULL DEFAULT now(),
  autor TEXT NOT NULL,
  entitat TEXT NOT NULL CHECK (entitat IN ('curso', 'asignatura', 'modo', 'banco', 'pregunta')),
  entitat_id BIGINT NOT NULL,
  banco_id BIGINT,
  accio TEXT NOT NULL CHECK (accio IN ('crea', 'edita', 'borra', 'importa')),
  abans JSONB,
  despres JSONB
);
CREATE INDEX canvis_entitat_idx ON canvis (entitat, entitat_id, quan DESC);
CREATE INDEX canvis_banco_idx ON canvis (banco_id, quan DESC);

-- Tokens de los agentes (MCP): uno por persona. Solo se guarda el hash. Los de
-- "professor" solo llegan a sus asignaturas (tokens_assignatures).
CREATE TABLE tokens_agent (
  id BIGSERIAL PRIMARY KEY,
  nom TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('admin', 'professor')),
  hash TEXT NOT NULL UNIQUE,
  creat_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultim_us TIMESTAMPTZ,
  revocat_en TIMESTAMPTZ
);

CREATE TABLE tokens_assignatures (
  token_id BIGINT NOT NULL REFERENCES tokens_agent(id) ON DELETE CASCADE,
  asignatura_id BIGINT NOT NULL REFERENCES asignaturas(id) ON DELETE CASCADE,
  PRIMARY KEY (token_id, asignatura_id)
);

ALTER TABLE canvis ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens_agent ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens_assignatures ENABLE ROW LEVEL SECURITY;
