const express = require('express');
const router = express.Router();
const RecipesModel = require('../models/recipes.model');
const authMiddleware = require('../middlewares/auth');
const { optionalAuth } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { writeLimiter } = require('../middlewares/rateLimiter');
const { createRecipeSchema, updateRecipeSchema, listRecipesSchema } = require('../validations/recipe.schema');
const {
  uploadToCloudinary, destroyFromCloudinary, uploadImages, withUpload, MAX_IMAGENES,
} = require('../middlewares/upload');
const { makeUniqueSlug } = require('../utils/generateSlug');
const { getClient } = require('../config/db');
const { prepararVideo } = require('../utils/video');
const { serverError, parseId, buildPagination, cleanSearch, registerAudit } = require('../utils/helpers');

const TRANSFORMACION = { width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' };

const validationError = (res, error) => {
  const messages = error.details.map((d) => d.message.replace(/"/g, ''));
  return res.status(400).json({ success: false, message: messages[0] || 'Error de validación', errors: messages });
};

const subirImagenes = (files) => Promise.all(
  files.map((f) => uploadToCloudinary(f.buffer, { folder: 'yum_yum/recipes', transformation: TRANSFORMACION }))
);

const fkError = (error) => error?.code === '23503';

router.get('/', optionalAuth, validate(listRecipesSchema, 'query'), async (req, res) => {
  try {
    const { page, limit } = buildPagination(req.query.page, req.query.limit || 12);
    // "Siguiendo": solo las recetas de los cocineros que sigue quien pide.
    let usuario_ids;
    if (req.query.siguiendo) {
      if (!req.usuario) return res.status(401).json({ success: false, message: 'Inicia sesión para ver a quienes sigues' });
      const { data: seguidos, error: sErr } = await getClient().from('seguidores').select('seguido_id').eq('seguidor_id', req.usuario.id);
      if (sErr) throw sErr;
      usuario_ids = seguidos.map((s) => s.seguido_id);
      if (!usuario_ids.length) return res.json({ success: true, data: [], total: 0, page, limit, sigue_a: 0 });
    }
    const result = await RecipesModel.findAll({
      usuario_ids,
      page,
      limit,
      categoria_id: req.query.categoria_id || null,
      search: cleanSearch(req.query.search || req.query.q),
      dificultad: req.query.dificultad,
      tiempo_max: req.query.tiempo_max,
      ordenar: req.query.ordenar,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    serverError(res, 'Error al obtener recetas', error);
  }
});

router.get('/user/:userId', async (req, res) => {
  try {
    const userId = parseId(req.params.userId);
    if (!userId) return res.status(400).json({ success: false, message: 'Usuario inválido' });
    const { page, limit } = buildPagination(req.query.page, req.query.limit || 12);
    const result = await RecipesModel.findByUserId(userId, { page, limit });
    res.json({ success: true, ...result });
  } catch (error) {
    serverError(res, 'Error al obtener recetas del usuario', error);
  }
});

router.get('/:identificador', optionalAuth, async (req, res) => {
  try {
    const { identificador } = req.params;
    if (!/^[a-z0-9-]{1,130}$/i.test(identificador)) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }
    const id = parseId(identificador);
    const receta = id ? await RecipesModel.findById(id) : await RecipesModel.findBySlug(identificador.toLowerCase());
    if (!receta) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }

    const supabase = getClient();
    const [pasos, ingredientes, personal] = await Promise.all([
      RecipesModel.getPasos(receta.id),
      RecipesModel.getIngredientes(receta.id),
      // Con sesión, la respuesta trae tu calificación y si la guardaste: antes
      // eran dos llamadas extra y tu propia nota nunca se mostraba.
      req.usuario
        ? Promise.all([
          supabase.from('ratings').select('puntaje').eq('usuario_id', req.usuario.id).eq('receta_id', receta.id).maybeSingle(),
          supabase.from('favoritos').select('receta_id').eq('usuario_id', req.usuario.id).eq('receta_id', receta.id).maybeSingle(),
        ])
        : Promise.resolve(null),
    ]);

    res.json({
      success: true,
      data: {
        ...receta,
        pasos,
        ingredientes,
        mi_puntaje: personal?.[0]?.data?.puntaje || 0,
        es_favorito: Boolean(personal?.[1]?.data),
      },
    });
  } catch (error) {
    serverError(res, 'Error al obtener receta', error);
  }
});

router.post('/', authMiddleware, writeLimiter, withUpload(uploadImages), async (req, res) => {
  const { error: valError, value: datos } = createRecipeSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (valError) return validationError(res, valError);
  // Un enlace corto de TikTok se abre para guardar el enlace real del video.
  const errorVideo = await prepararVideo(datos);
  if (errorVideo) return res.status(400).json({ success: false, message: errorVideo });

  const files = req.files || [];
  let subidas = [];
  let receta = null;

  try {
    // Las imágenes se suben antes de tocar la base: si Cloudinary falla, no
    // queda una receta a medias sin fotos.
    subidas = await subirImagenes(files);

    const slug = await makeUniqueSlug(getClient(), datos.titulo);
    receta = await RecipesModel.create({
      usuario_id: req.usuario.id,
      titulo: datos.titulo,
      slug,
      descripcion: datos.descripcion,
      tiempo_preparacion: datos.tiempo_preparacion,
      dificultad: datos.dificultad,
      porciones: datos.porciones,
      categoria_id: datos.categoria_id,
      video_url: datos.video_url || null,
      video_tipo: datos.video_url ? datos.video_tipo : null,
    });

    await Promise.all([
      RecipesModel.addImagenes(subidas.map((r, i) => ({
        receta_id: receta.id, url: r.secure_url, public_id: r.public_id, orden: i + 1,
      }))),
      RecipesModel.setIngredientes(receta.id, datos.ingredientes),
      RecipesModel.setPasos(receta.id, datos.pasos),
    ]);

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'CREATE', entidad: 'recetas', entidad_id: receta.id,
      detalles: { titulo: receta.titulo }, ip: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Receta creada exitosamente',
      data: { id: receta.id, slug: receta.slug },
    });
  } catch (error) {
    // Deshace lo hecho: la receta (en cascada ingredientes, pasos e imágenes)
    // y los archivos ya subidos a Cloudinary.
    if (receta) await RecipesModel.delete(receta.id).catch(() => {});
    await destroyFromCloudinary(subidas.map((s) => s.public_id));
    if (fkError(error)) return res.status(400).json({ success: false, message: 'La categoría elegida no existe' });
    serverError(res, 'Error al crear receta', error);
  }
});

router.put('/:id', authMiddleware, writeLimiter, withUpload(uploadImages), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ success: false, message: 'Receta no encontrada' });

  let subidas = [];
  try {
    const actual = await RecipesModel.getOwnerId(id);
    if (!actual) return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    if (actual.usuario_id !== req.usuario.id) {
      return res.status(403).json({ success: false, message: 'No eres el propietario de esta receta' });
    }

    const { error: valError, value: datos } = updateRecipeSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (valError) return validationError(res, valError);
    const errorVideo = await prepararVideo(datos);
    if (errorVideo) return res.status(400).json({ success: false, message: errorVideo });

    const files = req.files || [];
    const existentes = await RecipesModel.getImagenes(id);

    // Sin `imagenes_conservar` (clientes antiguos) se mantiene el
    // comportamiento previo: imágenes nuevas reemplazan a todas.
    const conservarIds = Array.isArray(datos.imagenes_conservar)
      ? datos.imagenes_conservar
      : (files.length ? [] : existentes.map((img) => img.id));
    const conservar = existentes.filter((img) => conservarIds.includes(img.id));
    const eliminar = existentes.filter((img) => !conservarIds.includes(img.id));

    if (conservar.length + files.length > MAX_IMAGENES) {
      return res.status(400).json({ success: false, message: `Máximo ${MAX_IMAGENES} imágenes por receta` });
    }

    const updateData = {};
    ['titulo', 'descripcion', 'tiempo_preparacion', 'dificultad', 'porciones', 'categoria_id', 'video_url', 'video_tipo'].forEach((f) => {
      if (datos[f] !== undefined) updateData[f] = datos[f];
    });
    // El formulario envía cadena vacía para quitar un video ya guardado;
    // en la tabla eso debe quedar como NULL, no como ''.
    if (updateData.video_url === '' || updateData.video_url === null) {
      updateData.video_url = null;
      updateData.video_tipo = null;
    } else if (updateData.video_tipo === '') {
      updateData.video_tipo = null;
    }
    if (updateData.titulo && updateData.titulo !== actual.titulo) {
      updateData.slug = await makeUniqueSlug(getClient(), updateData.titulo, id);
    }

    subidas = await subirImagenes(files);
    const receta = await RecipesModel.update(id, updateData);

    await RecipesModel.deleteImagenesByIds(eliminar.map((img) => img.id));
    // Reordena las conservadas primero (1..n) y agrega las nuevas detrás.
    await Promise.all(conservar
      .sort((a, b) => conservarIds.indexOf(a.id) - conservarIds.indexOf(b.id))
      .map((img, i) => (img.orden !== i + 1 ? RecipesModel.setOrdenImagen(img.id, i + 1) : null)));
    await RecipesModel.addImagenes(subidas.map((r, i) => ({
      receta_id: id, url: r.secure_url, public_id: r.public_id, orden: conservar.length + i + 1,
    })));
    await destroyFromCloudinary(eliminar.map((img) => img.public_id));

    if (datos.ingredientes) await RecipesModel.setIngredientes(id, datos.ingredientes);
    if (datos.pasos) await RecipesModel.setPasos(id, datos.pasos);

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'UPDATE', entidad: 'recetas', entidad_id: id,
      detalles: { titulo: receta.titulo, campos: Object.keys(updateData) }, ip: req.ip,
    });

    res.json({ success: true, message: 'Receta actualizada exitosamente', data: { id, slug: receta.slug } });
  } catch (error) {
    await destroyFromCloudinary(subidas.map((s) => s.public_id));
    if (fkError(error)) return res.status(400).json({ success: false, message: 'La categoría elegida no existe' });
    serverError(res, 'Error al actualizar receta', error);
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    const receta = await RecipesModel.getOwnerId(id);
    if (!receta) return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    if (receta.usuario_id !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ success: false, message: 'No autorizado' });
    }

    const imagenes = await RecipesModel.getImagenes(id);
    await RecipesModel.delete(id);
    await destroyFromCloudinary(imagenes.map((img) => img.public_id));

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'DELETE', entidad: 'recetas', entidad_id: id,
      detalles: { titulo: receta.titulo }, ip: req.ip,
    });

    res.json({ success: true, message: 'Receta eliminada exitosamente' });
  } catch (error) {
    serverError(res, 'Error al eliminar receta', error);
  }
});

module.exports = router;
