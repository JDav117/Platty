-- =============================================================
-- Platty - Endurecimiento de seguridad y rendimiento
-- =============================================================
-- Por que:
--
-- 1) RLS. Supabase expone cada tabla del esquema public por su API REST.
--    Con RLS desactivado, cualquiera con la anon key (que no es secreta:
--    esta pensada para ir en el navegador) podia leer `usuarios` entera,
--    con hashes de contrasena, codigos OTP y tokens de recuperacion.
--    Activar RLS sin politicas niega todo a `anon` y `authenticated`.
--    El backend usa la service_role key, que ignora RLS: no cambia nada
--    para la aplicacion.
--
-- 2) La vista recetas_stats corria con los permisos de su duenio, asi que
--    saltaba el RLS de las tablas. security_invoker la hace respetarlo.
--
-- 3) increment_token_version era SECURITY DEFINER y ejecutable por anon:
--    cualquiera podia cerrar la sesion de cualquier usuario llamandola.
--    get_monthly_counts aceptaba cualquier nombre de tabla.
--
-- 4) get_top_creators reemplaza el N+1 del dashboard (una consulta de
--    conteo por cada usuario registrado).
--
-- Es idempotente: se puede ejecutar mas de una vez.
-- =============================================================

-- ---------- 1. RLS en todas las tablas ----------
ALTER TABLE usuarios              ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias            ENABLE ROW LEVEL SECURITY;
ALTER TABLE recetas               ENABLE ROW LEVEL SECURITY;
ALTER TABLE recetas_imagenes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE recetas_pasos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE recetas_ingredientes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings               ENABLE ROW LEVEL SECURITY;
ALTER TABLE comentarios           ENABLE ROW LEVEL SECURITY;
ALTER TABLE favoritos             ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria             ENABLE ROW LEVEL SECURITY;

-- ---------- 2. La vista respeta el RLS de quien consulta ----------
ALTER VIEW recetas_stats SET (security_invoker = true);

-- ---------- 3. Funciones: solo el backend ----------
CREATE OR REPLACE FUNCTION get_monthly_counts(tabla TEXT)
RETURNS TABLE(mes INT, anio INT, total BIGINT) AS $$
BEGIN
  IF tabla NOT IN ('usuarios', 'recetas', 'comentarios', 'ratings', 'favoritos') THEN
    RAISE EXCEPTION 'Tabla no permitida: %', tabla;
  END IF;
  RETURN QUERY EXECUTE
    format(
      'SELECT EXTRACT(MONTH FROM created_at)::INT AS mes,
              EXTRACT(YEAR FROM created_at)::INT AS anio,
              COUNT(*)::BIGINT AS total
       FROM %I
       WHERE created_at >= date_trunc(''month'', NOW()) - INTERVAL ''11 months''
       GROUP BY anio, mes
       ORDER BY anio DESC, mes DESC',
      tabla
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION increment_token_version(user_id INT)
RETURNS INT AS $$
  UPDATE usuarios
  SET token_version = token_version + 1, updated_at = NOW()
  WHERE id = user_id
  RETURNING token_version;
$$ LANGUAGE SQL SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION get_top_creators(lim INT DEFAULT 5)
RETURNS TABLE(id INT, nombre1 VARCHAR, apellido1 VARCHAR, avatar_url VARCHAR, total_recetas BIGINT) AS $$
  SELECT u.id, u.nombre1, u.apellido1, u.avatar_url, COUNT(r.id)::BIGINT AS total_recetas
  FROM usuarios u
  JOIN recetas r ON r.usuario_id = u.id
  GROUP BY u.id
  ORDER BY total_recetas DESC, u.id
  LIMIT GREATEST(1, LEAST(lim, 50));
$$ LANGUAGE SQL STABLE SET search_path = public;

REVOKE ALL ON FUNCTION get_monthly_counts(TEXT)      FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION increment_token_version(INT)  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION get_top_creators(INT)         FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION get_monthly_counts(TEXT)     TO service_role;
GRANT EXECUTE ON FUNCTION increment_token_version(INT) TO service_role;
GRANT EXECUTE ON FUNCTION get_top_creators(INT)        TO service_role;

-- ---------- 4. Indices que faltaban ----------
-- La clave primaria de favoritos empieza por usuario_id: contar los
-- favoritos de una receta recorria la tabla entera.
CREATE INDEX IF NOT EXISTS idx_favoritos_receta ON favoritos(receta_id);
CREATE INDEX IF NOT EXISTS idx_favoritos_usuario_fecha ON favoritos(usuario_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comentarios_receta_parent ON comentarios(receta_id, parent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usuarios_created ON usuarios(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recetas_dificultad ON recetas(dificultad);
CREATE INDEX IF NOT EXISTS idx_usuarios_reset_token ON usuarios(reset_token) WHERE reset_token IS NOT NULL;
