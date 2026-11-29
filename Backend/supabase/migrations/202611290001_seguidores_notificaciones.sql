-- =============================================================
-- Platty - Seguir cocineros y notificaciones
-- =============================================================
-- seguidores: quién sigue a quién. Nadie se sigue a sí mismo.
--
-- notificaciones: avisos para el dueño de una receta o un comentario
-- cuando alguien comenta, responde, califica, guarda o empieza a
-- seguirlo. usuario_id es quien recibe el aviso; actor_id, quien hizo la
-- acción (nunca la misma persona). Los avisos de "guardó", "calificó" y
-- "te sigue" se reemplazan en lugar de acumularse; eso lo hace el
-- backend al crearlos.
--
-- Todo se borra en cascada con el usuario, la receta o el comentario.
-- RLS activado sin políticas, como el resto: solo el backend las usa.
--
-- Es idempotente: se puede ejecutar más de una vez.
-- =============================================================

CREATE TABLE IF NOT EXISTS seguidores (
  seguidor_id  INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  seguido_id   INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (seguidor_id, seguido_id),
  CHECK (seguidor_id <> seguido_id)
);

CREATE INDEX IF NOT EXISTS idx_seguidores_seguido ON seguidores(seguido_id);

CREATE TABLE IF NOT EXISTS notificaciones (
  id             SERIAL PRIMARY KEY,
  usuario_id     INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  actor_id       INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo           VARCHAR(20) NOT NULL
                 CHECK (tipo IN ('comentario', 'respuesta', 'calificacion', 'favorito', 'seguidor')),
  receta_id      INT REFERENCES recetas(id) ON DELETE CASCADE,
  comentario_id  INT REFERENCES comentarios(id) ON DELETE CASCADE,
  puntaje        SMALLINT CHECK (puntaje BETWEEN 1 AND 5),
  leida          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (usuario_id <> actor_id)
);

CREATE INDEX IF NOT EXISTS idx_notificaciones_usuario
  ON notificaciones(usuario_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notificaciones_no_leidas
  ON notificaciones(usuario_id) WHERE leida = FALSE;

ALTER TABLE seguidores     ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
