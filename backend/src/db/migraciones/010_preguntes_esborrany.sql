-- Preguntas creadas por un agente (MCP) que aún no se han publicado: están
-- inactivas y "publica" las activa. Así no se confunden con las que alguien
-- desactivó a propósito. Activarlas desde la consola también las publica.
ALTER TABLE preguntas ADD COLUMN esborrany BOOLEAN NOT NULL DEFAULT false;
