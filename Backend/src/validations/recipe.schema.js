const Joi = require('joi');

const UNIDADES_MEDIDA = [
  'kg', 'g', 'mg', 'l', 'ml', 'unidades', 'tazas', 'cucharadas',
  'cucharaditas', 'pizca', 'al_gusto', 'oz', 'lb', 'paquete', 'lata', 'diente'
];

const MAX_INGREDIENTES = 60;
const MAX_PASOS = 40;

const ingredientSchema = Joi.object({
  nombre: Joi.string().trim().min(1).max(200).required(),
  cantidad: Joi.number().positive().max(100000).precision(2).required(),
  unidad: Joi.string().valid(...UNIDADES_MEDIDA).required(),
});

const pasoSchema = Joi.object({
  descripcion: Joi.string().trim().min(1).max(2000).required(),
  orden: Joi.number().integer().min(1).max(MAX_PASOS).required(),
});

// Las recetas viajan como multipart/form-data, asi que `ingredientes` y
// `pasos` llegan como strings JSON, no como arrays: Joi.array() los
// rechazaba y ninguna receta podia crearse. Este helper acepta las dos
// formas, parsea el string cuando hace falta y valida el contenido,
// devolviendo el array ya convertido (cantidades como numeros).
const jsonArrayOf = (itemSchema, { min = 1, max = 100 } = {}) =>
  Joi.any().custom((value, helpers) => {
    const label = helpers.state.path.join('.');
    let arr = value;

    if (typeof arr === 'string') {
      if (arr.length > 200000) return helpers.message(`"${label}" es demasiado grande`);
      try {
        arr = JSON.parse(arr);
      } catch {
        return helpers.message(`"${label}" no es JSON valido`);
      }
    }

    const { error, value: validated } = Joi.array().items(itemSchema).min(min).max(max).validate(arr);
    if (error) return helpers.message(`"${label}" ${error.details[0].message}`);
    return validated;
  });

// El video se pinta dentro de un <iframe> o un <video>. Sin restringir el
// origen, cualquier URL (una página de phishing, por ejemplo) quedaba
// incrustada dentro de Platty con su apariencia.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

const extractYoutubeId = (raw) => {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\.|^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else {
        const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
        if (m) id = m[1];
      }
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
  } catch {
    return null;
  }
};

// TikTok: el id del video son 15 a 21 dígitos. Formatos que se aceptan:
// tiktok.com/@usuario/video/ID, m.tiktok.com/v/ID.html, /embed/v2/ID y
// /player/v1/ID. Los enlaces cortos que da el botón Compartir
// (vm.tiktok.com/…, vt.tiktok.com/…, tiktok.com/t/…) no traen el id: el
// backend los abre para ver a dónde redirigen (utils/video.js).
const esHostTiktok = (host) => host === 'tiktok.com' || host.endsWith('.tiktok.com');

const extractTiktokId = (raw) => {
  try {
    const url = new URL(raw);
    if (!esHostTiktok(url.hostname)) return null;
    const m = url.pathname.match(/\/(?:video|v|embed\/v2|player\/v1)\/(\d{15,21})(?:\.html)?\/?$/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
};

const isTiktokShortLink = (raw) => {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    if (url.hostname === 'vm.tiktok.com' || url.hostname === 'vt.tiktok.com') return /^\/[A-Za-z0-9]+\/?$/.test(url.pathname);
    return esHostTiktok(url.hostname) && /^\/t\/[A-Za-z0-9]+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
};

// Forma canónica que se guarda: con el usuario si el enlace lo trae.
const tiktokCanonico = (raw, id) => {
  const user = String(raw).match(/tiktok\.com\/@([A-Za-z0-9._-]{1,40})\//);
  return user ? `https://www.tiktok.com/@${user[1]}/video/${id}` : `https://m.tiktok.com/v/${id}.html`;
};

const videoFields = {
  video_url: Joi.string().trim().max(500).uri({ scheme: ['https'] }).allow('', null).messages({
    'string.uri': 'La URL del video debe empezar por https://',
    'string.uriCustomScheme': 'La URL del video debe empezar por https://',
  }),
  // El tipo lo decide el enlace (checkVideo); se acepta por compatibilidad.
  video_tipo: Joi.string().valid('youtube', 'tiktok').allow('', null),
};

const checkVideo = (value, helpers) => {
  const url = value.video_url;
  if (!url) return value;
  // La plataforma se reconoce por el propio enlace. Se guarda la forma
  // canónica: el frontend arma el reproductor a partir del id.
  const yt = extractYoutubeId(url);
  if (yt) return { ...value, video_url: `https://www.youtube.com/watch?v=${yt}`, video_tipo: 'youtube' };
  const tt = extractTiktokId(url);
  if (tt) return { ...value, video_url: tiktokCanonico(url, tt), video_tipo: 'tiktok' };
  // Enlace corto de TikTok: la ruta lo resuelve antes de guardar.
  if (isTiktokShortLink(url)) return { ...value, video_tipo: 'tiktok', tiktok_corto: true };
  return helpers.message('Pega el enlace de un video de YouTube o de TikTok');
};

// Para cuántas personas rinde la receta.
const porcionesSchema = Joi.number().integer().min(1).max(50).messages({ 'number.base': 'Las porciones deben ser un número entero entre 1 y 50', 'number.integer': 'Las porciones deben ser un número entero entre 1 y 50', 'number.min': 'Las porciones deben ser un número entero entre 1 y 50', 'number.max': 'Las porciones deben ser un número entero entre 1 y 50' });

const createRecipeSchema = Joi.object({
  titulo: Joi.string().trim().min(3).max(200).required().messages({
    'string.min': 'El título debe tener al menos 3 caracteres',
    'any.required': 'El título es requerido',
  }),
  descripcion: Joi.string().trim().min(10).max(2000).required().messages({
    'string.min': 'La descripción debe tener al menos 10 caracteres',
  }),
  tiempo_preparacion: Joi.number().integer().min(1).max(10080).required(),
  dificultad: Joi.string().valid('facil', 'media', 'dificil').required(),
  porciones: porcionesSchema.default(4),
  categoria_id: Joi.number().integer().positive().required(),
  ingredientes: jsonArrayOf(ingredientSchema, { max: MAX_INGREDIENTES }).required(),
  pasos: jsonArrayOf(pasoSchema, { max: MAX_PASOS }).required(),
  ...videoFields,
}).custom(checkVideo);

// Al editar, el formulario indica qué imágenes ya guardadas se conservan.
// Antes, subir una imagen nueva borraba todas las anteriores y quitar una
// imagen existente no se guardaba nunca.
const imagenesConservar = Joi.any().custom((value, helpers) => {
  let arr = value;
  if (typeof arr === 'string') {
    try { arr = JSON.parse(arr); } catch { return helpers.message('"imagenes_conservar" no es JSON valido'); }
  }
  const { error, value: ids } = Joi.array().items(Joi.number().integer().positive()).max(5).unique().validate(arr);
  if (error) return helpers.message(`"imagenes_conservar" ${error.details[0].message}`);
  return ids;
});

const updateRecipeSchema = Joi.object({
  titulo: Joi.string().trim().min(3).max(200),
  descripcion: Joi.string().trim().min(10).max(2000),
  tiempo_preparacion: Joi.number().integer().min(1).max(10080),
  dificultad: Joi.string().valid('facil', 'media', 'dificil'),
  porciones: porcionesSchema,
  categoria_id: Joi.number().integer().positive(),
  ingredientes: jsonArrayOf(ingredientSchema, { max: MAX_INGREDIENTES }),
  pasos: jsonArrayOf(pasoSchema, { max: MAX_PASOS }),
  imagenes_conservar: imagenesConservar,
  ...videoFields,
}).custom(checkVideo);

const listRecipesSchema = Joi.object({
  page: Joi.number().integer().min(1).max(10000),
  limit: Joi.number().integer().min(1).max(50),
  categoria_id: Joi.number().integer().positive(),
  search: Joi.string().trim().max(80).allow(''),
  q: Joi.string().trim().max(80).allow(''),
  dificultad: Joi.string().valid('facil', 'media', 'dificil'),
  tiempo_max: Joi.number().integer().min(1).max(10080),
  ordenar: Joi.string().valid('recientes', 'rating', 'populares', 'comentarios', 'rapidas'),
  // Solo recetas de quienes sigue el usuario (exige sesión).
  siguiendo: Joi.boolean(),
}).unknown(false);

const categorySchema = Joi.object({
  nombre: Joi.string().trim().min(3).max(100).required(),
  descripcion: Joi.string().trim().max(500).allow('', null),
});

module.exports = {
  createRecipeSchema,
  updateRecipeSchema,
  listRecipesSchema,
  categorySchema,
  extractYoutubeId,
  extractTiktokId,
  isTiktokShortLink,
  tiktokCanonico,
  UNIDADES_MEDIDA,
};
