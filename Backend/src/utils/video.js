const { extractTiktokId, tiktokCanonico } = require('../validations/recipe.schema');

// Los enlaces cortos de TikTok (vm.tiktok.com/…, vt.tiktok.com/…,
// tiktok.com/t/…) redirigen al video. Se siguen las redirecciones a mano y
// solo dentro de tiktok.com: el servidor nunca visita otro sitio por un
// enlace que escribió un usuario (evita usarlo para alcanzar redes internas).
const MAX_SALTOS = 4;

const esTiktokHttps = (raw) => {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && (u.hostname === 'tiktok.com' || u.hostname.endsWith('.tiktok.com'));
  } catch {
    return false;
  }
};

// Devuelve el enlace canónico del video o null si no se pudo resolver.
const resolverTiktokCorto = async (url, { fetchImpl = fetch, timeoutMs = 5000 } = {}) => {
  let actual = url;
  for (let i = 0; i < MAX_SALTOS; i += 1) {
    if (!esTiktokHttps(actual)) return null;
    const id = extractTiktokId(actual);
    if (id) return tiktokCanonico(actual, id);
    try {
      const res = await fetchImpl(actual, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PlattyBot/1.0)' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const destino = res.headers.get('location');
      if (!destino) return null;
      actual = new URL(destino, actual).href;
    } catch {
      return null;
    }
  }
  return null;
};

// Aplica la resolución a los datos validados de una receta. Devuelve un
// mensaje de error para el usuario, o null si todo quedó listo.
const prepararVideo = async (datos, opciones) => {
  if (!datos.tiktok_corto) return null;
  delete datos.tiktok_corto;
  const final = await resolverTiktokCorto(datos.video_url, opciones);
  if (!final) return 'No pudimos abrir ese enlace de TikTok. Copia el enlace completo del video e inténtalo de nuevo.';
  datos.video_url = final;
  datos.video_tipo = 'tiktok';
  return null;
};

module.exports = { resolverTiktokCorto, prepararVideo };
