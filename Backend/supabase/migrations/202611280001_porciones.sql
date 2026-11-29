-- =============================================================
-- Platty - Porciones por receta
-- =============================================================
-- Para cuántas personas rinde la receta. El detalle permite cambiar
-- ese número y recalcula las cantidades de los ingredientes.
--
-- Las recetas existentes quedan en 4 (lo más común en recetas
-- caseras); su autor puede corregirlo al editarlas.
--
-- La vista recetas_stats se recrea para exponer la columna nueva.
-- CREATE OR REPLACE VIEW solo permite agregar columnas al final, y hay
-- que repetir security_invoker (migración 202611270001) para que la
-- vista siga respetando el RLS de quien consulta.
--
-- Es idempotente: se puede ejecutar más de una vez.
-- =============================================================

ALTER TABLE recetas
  ADD COLUMN IF NOT EXISTS porciones SMALLINT NOT NULL DEFAULT 4
  CHECK (porciones BETWEEN 1 AND 50);

CREATE OR REPLACE VIEW recetas_stats
WITH (security_invoker = true) AS
SELECT
  r.id,
  r.titulo,
  r.slug,
  r.descripcion,
  r.tiempo_preparacion,
  r.dificultad,
  r.created_at,
  r.usuario_id,
  u.nombre1 || ' ' || u.apellido1 AS creador_nombre,
  u.avatar_url AS creador_avatar,
  c.nombre AS categoria,
  COALESCE(AVG(rt.puntaje), 0) AS avg_rating,
  COUNT(DISTINCT rt.usuario_id) AS total_ratings,
  COUNT(DISTINCT co.id) AS total_comentarios,
  COUNT(DISTINCT f.usuario_id) AS total_favoritos,
  r.categoria_id,
  r.video_url,
  r.video_tipo,
  r.updated_at,
  -- ----- columna agregada por esta migración -----
  r.porciones
FROM recetas r
LEFT JOIN usuarios u ON r.usuario_id = u.id
LEFT JOIN categorias c ON r.categoria_id = c.id
LEFT JOIN ratings rt ON r.id = rt.receta_id
LEFT JOIN comentarios co ON r.id = co.receta_id
LEFT JOIN favoritos f ON r.id = f.receta_id
GROUP BY r.id, u.nombre1, u.apellido1, u.avatar_url, c.nombre;
