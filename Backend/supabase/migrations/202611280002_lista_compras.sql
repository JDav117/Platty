-- =============================================================
-- Platty - Lista de compras
-- =============================================================
-- Cada fila es un ingrediente de la lista de un usuario. Las filas que
-- vienen de una receta guardan receta_id y las porciones elegidas, para
-- mostrar de dónde sale cada cosa y para que volver a agregar la misma
-- receta reemplace su parte (sirve para cambiar las porciones). Las
-- filas sin receta son las que el usuario escribe a mano.
--
-- La app suma las cantidades al mostrar la lista (mismo nombre y
-- unidad), así que aquí se guardan por separado.
--
-- RLS activado sin políticas, como el resto de tablas: solo el backend
-- (service_role) la lee y la escribe.
--
-- Es idempotente: se puede ejecutar más de una vez.
-- =============================================================

CREATE TABLE IF NOT EXISTS lista_compras (
  id          SERIAL PRIMARY KEY,
  usuario_id  INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  receta_id   INT REFERENCES recetas(id) ON DELETE CASCADE,
  porciones   SMALLINT CHECK (porciones BETWEEN 1 AND 50),
  nombre      VARCHAR(200) NOT NULL,
  cantidad    NUMERIC(10, 2),
  unidad      VARCHAR(20),
  comprado    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lista_compras_usuario ON lista_compras(usuario_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lista_compras_receta ON lista_compras(usuario_id, receta_id);

ALTER TABLE lista_compras ENABLE ROW LEVEL SECURITY;
