-- =============================================================
-- Platty - Videos de TikTok
-- =============================================================
-- Las recetas pueden enlazar un video de YouTube o de TikTok. El
-- video lo aloja la plataforma: Platty guarda solo el enlace, así nadie
-- sube archivos de video pesados.
--
-- 'cloudinary' se queda en el tipo (PostgreSQL no permite quitar un
-- valor de un ENUM sin recrearlo), pero la app ya no lo ofrece ni lo
-- acepta. Ninguna receta lo usaba.
--
-- Es idempotente: se puede ejecutar más de una vez.
-- =============================================================

ALTER TYPE video_tipo ADD VALUE IF NOT EXISTS 'tiktok';
