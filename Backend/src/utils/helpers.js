const registerAudit = async (supabase, { usuario_id, accion, entidad, entidad_id, detalles, ip }) => {
  try {
    const { error } = await supabase.from('auditoria').insert({
      usuario_id: usuario_id || null,
      accion,
      entidad,
      entidad_id: entidad_id || null,
      detalles: detalles || {},
      // Antes leía `req?.ip` con `req` sin declarar: el ReferenceError caía en
      // el catch y la auditoría se perdía en silencio cuando no llegaba la IP.
      ip: ip || null,
    });
    if (error) throw error;
  } catch (err) {
    console.error('Error registrando auditoría:', err.message);
  }
};

const MAX_LIMIT = 50;

// Toda ruta paginada pasa por aquí: sin tope, `?limit=100000` obligaba a la
// base a devolver la tabla entera en una sola respuesta.
const buildPagination = (page = 1, limit = 12, max = MAX_LIMIT) => {
  const p = Math.max(1, Number.parseInt(page, 10) || 1);
  const l = Math.min(max, Math.max(1, Number.parseInt(limit, 10) || 12));
  return { page: p, limit: l, offset: (p - 1) * l };
};

// Devuelve el entero positivo o null. parseInt('12abc') daba 12 y
// parseInt('abc') daba NaN, que viajaba a la consulta como "NaN".
const parseId = (value) => {
  if (typeof value === 'number') return Number.isInteger(value) && value > 0 ? value : null;
  if (typeof value !== 'string' || !/^\d{1,10}$/.test(value)) return null;
  const n = Number(value);
  return n > 0 && n <= 2147483647 ? n : null;
};

// PostgREST interpreta la coma y los paréntesis como sintaxis dentro de .or(),
// así que un texto de búsqueda como "arroz, pollo" rompía la consulta entera
// (PGRST100: failed to parse logic tree). Entre comillas dobles el valor pasa
// a ser literal. JSON.stringify aplica exactamente ese escapado: envuelve en
// comillas dobles y escapa las barras invertidas y comillas del propio texto.
const orLiteral = (value) => JSON.stringify(String(value));

// En ILIKE el % y el _ son comodines: un email como "a_b@gmail.com" debe
// compararse literal, no como patrón.
const escapeLike = (value) => String(value).replace(/[\\%_]/g, (c) => `\\${c}`);

// El texto de búsqueda se recorta y se limita: un patrón de 10 KB en un
// ILIKE sobre la vista es trabajo inútil para la base.
const cleanSearch = (value, max = 80) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
};

// Los detalles internos (mensajes de Postgres, nombres de columnas, rutas de
// archivo) no deben viajar al cliente: quedan en el log del servidor y afuera
// sale unicamente el mensaje de negocio.
const serverError = (res, message, error) => {
  console.error(message + ':', error?.message || error);
  // Un error marcado como público (p. ej. Cloudinary sin configurar) lleva su
  // propio código y un mensaje pensado para el usuario.
  if (error?.expose && Number.isInteger(error.statusCode)) {
    return res.status(error.statusCode).json({ success: false, message: error.message });
  }
  return res.status(500).json({ success: false, message });
};

module.exports = { registerAudit, buildPagination, parseId, orLiteral, escapeLike, cleanSearch, serverError, MAX_LIMIT };
