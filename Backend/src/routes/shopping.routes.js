const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { writeLimiter } = require('../middlewares/rateLimiter');
const { recetaEnListaSchema, itemManualSchema, compradoSchema } = require('../validations/shopping.schema');
const RecipesModel = require('../models/recipes.model');
const { getClient } = require('../config/db');
const { serverError, parseId } = require('../utils/helpers');

// Tope por usuario: una lista de compras real no pasa de unas decenas de
// cosas; esto solo evita que alguien llene la tabla.
const MAX_FILAS = 300;

router.use(authMiddleware);

// La lista completa, con el título y el slug de cada receta de origen.
// Todas las operaciones devuelven la lista actualizada: la pantalla no
// necesita una segunda petición.
const listar = async (usuarioId) => {
  const supabase = getClient();
  const { data, error } = await supabase
    .from('lista_compras')
    .select('id, receta_id, porciones, nombre, cantidad, unidad, comprado, created_at')
    .eq('usuario_id', usuarioId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;

  const ids = [...new Set(data.map((f) => f.receta_id).filter(Boolean))];
  let recetas = [];
  if (ids.length) {
    const { data: rs, error: rErr } = await supabase.from('recetas').select('id, titulo, slug').in('id', ids);
    if (rErr) throw rErr;
    recetas = rs;
  }
  const porId = Object.fromEntries(recetas.map((r) => [r.id, r]));
  return data.map((f) => ({
    ...f,
    cantidad: f.cantidad === null ? null : Number(f.cantidad),
    receta: f.receta_id ? porId[f.receta_id] || null : null,
  }));
};

const contarFilas = async (usuarioId) => {
  const { count, error } = await getClient()
    .from('lista_compras')
    .select('*', { count: 'exact', head: true })
    .eq('usuario_id', usuarioId);
  if (error) throw error;
  return count || 0;
};

const responder = async (res, usuarioId, status = 200, message) => {
  res.status(status).json({ success: true, ...(message && { message }), data: await listar(usuarioId) });
};

router.get('/', async (req, res) => {
  try {
    await responder(res, req.usuario.id);
  } catch (error) {
    serverError(res, 'Error al obtener la lista de compras', error);
  }
});

// Agrega (o reemplaza) los ingredientes de una receta.
router.put('/recetas/:recetaId', writeLimiter, validate(recetaEnListaSchema), async (req, res) => {
  try {
    const recetaId = parseId(req.params.recetaId);
    if (!recetaId) return res.status(400).json({ success: false, message: 'ID de receta inválido' });
    if (!(await RecipesModel.exists(recetaId))) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }

    const supabase = getClient();
    const usuarioId = req.usuario.id;
    const { porciones, items } = req.body;

    const { data: previas, error: prevErr } = await supabase
      .from('lista_compras').select('id').eq('usuario_id', usuarioId).eq('receta_id', recetaId);
    if (prevErr) throw prevErr;
    if ((await contarFilas(usuarioId)) - previas.length + items.length > MAX_FILAS) {
      return res.status(400).json({ success: false, message: `Tu lista ya está muy llena (máximo ${MAX_FILAS} cosas). Quita lo que ya compraste.` });
    }

    const { error: delErr } = await supabase
      .from('lista_compras').delete().eq('usuario_id', usuarioId).eq('receta_id', recetaId);
    if (delErr) throw delErr;
    const { error: insErr } = await supabase.from('lista_compras').insert(items.map((it) => ({
      usuario_id: usuarioId,
      receta_id: recetaId,
      porciones,
      nombre: it.nombre,
      cantidad: it.unidad === 'al_gusto' ? null : it.cantidad ?? null,
      unidad: it.unidad ?? null,
    })));
    if (insErr) throw insErr;

    await responder(res, usuarioId, previas.length ? 200 : 201, previas.length ? 'Lista actualizada' : 'Agregada a tu lista');
  } catch (error) {
    serverError(res, 'Error al agregar a la lista de compras', error);
  }
});

router.delete('/recetas/:recetaId', async (req, res) => {
  try {
    const recetaId = parseId(req.params.recetaId);
    if (!recetaId) return res.status(400).json({ success: false, message: 'ID de receta inválido' });
    const { error } = await getClient()
      .from('lista_compras').delete().eq('usuario_id', req.usuario.id).eq('receta_id', recetaId);
    if (error) throw error;
    await responder(res, req.usuario.id);
  } catch (error) {
    serverError(res, 'Error al quitar la receta de la lista', error);
  }
});

router.post('/items', writeLimiter, validate(itemManualSchema), async (req, res) => {
  try {
    const usuarioId = req.usuario.id;
    if ((await contarFilas(usuarioId)) >= MAX_FILAS) {
      return res.status(400).json({ success: false, message: `Tu lista ya está muy llena (máximo ${MAX_FILAS} cosas). Quita lo que ya compraste.` });
    }
    const { nombre, cantidad, unidad } = req.body;
    const { error } = await getClient().from('lista_compras').insert({
      usuario_id: usuarioId, nombre, cantidad: unidad === 'al_gusto' ? null : cantidad, unidad,
    });
    if (error) throw error;
    await responder(res, usuarioId, 201);
  } catch (error) {
    serverError(res, 'Error al agregar a la lista de compras', error);
  }
});

// Tachar no pasa por writeLimiter: en el súper se marcan muchas cosas
// seguidas y es una operación barata sobre filas propias.
router.patch('/comprado', validate(compradoSchema), async (req, res) => {
  try {
    const { ids, comprado } = req.body;
    const { error } = await getClient()
      .from('lista_compras').update({ comprado }).eq('usuario_id', req.usuario.id).in('id', ids);
    if (error) throw error;
    await responder(res, req.usuario.id);
  } catch (error) {
    serverError(res, 'Error al actualizar la lista de compras', error);
  }
});

router.delete('/items/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID inválido' });
    const { error } = await getClient()
      .from('lista_compras').delete().eq('usuario_id', req.usuario.id).eq('id', id);
    if (error) throw error;
    await responder(res, req.usuario.id);
  } catch (error) {
    serverError(res, 'Error al quitar de la lista de compras', error);
  }
});

// Vacía la lista, o solo lo ya comprado con ?solo=comprados.
router.delete('/', async (req, res) => {
  try {
    let query = getClient().from('lista_compras').delete().eq('usuario_id', req.usuario.id);
    if (req.query.solo === 'comprados') query = query.eq('comprado', true);
    const { error } = await query;
    if (error) throw error;
    await responder(res, req.usuario.id);
  } catch (error) {
    serverError(res, 'Error al vaciar la lista de compras', error);
  }
});

module.exports = router;
