const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { writeLimiter } = require('../middlewares/rateLimiter');
const { favoriteSchema } = require('../validations/user.schema');
const RecipesModel = require('../models/recipes.model');
const { getClient } = require('../config/db');
const { serverError, parseId, buildPagination } = require('../utils/helpers');
const { notificar, retirar } = require('../services/notifications.service');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const supabase = getClient();
    const { page, limit, offset } = buildPagination(req.query.page, req.query.limit || 12);

    const { data, error, count } = await supabase
      .from('favoritos')
      .select('receta_id', { count: 'exact' })
      .eq('usuario_id', req.usuario.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    const recetaIds = data.map((f) => f.receta_id);
    // Ahora las tarjetas de favoritos traen sus imágenes, como en el resto.
    const recetas = await RecipesModel.findByIds(recetaIds);
    const porId = Object.fromEntries(recetas.map((r) => [r.id, r]));

    res.json({
      success: true,
      data: recetaIds.map((id) => porId[id]).filter(Boolean),
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    serverError(res, 'Error al obtener favoritos', error);
  }
});

const contarFavoritos = async (recetaId) => {
  const { count } = await getClient()
    .from('favoritos')
    .select('*', { count: 'exact', head: true })
    .eq('receta_id', recetaId);
  return count || 0;
};

router.post('/toggle', authMiddleware, writeLimiter, validate(favoriteSchema), async (req, res) => {
  try {
    const { receta_id } = req.body;
    const supabase = getClient();

    const receta = await RecipesModel.getOwnerId(receta_id);
    if (!receta) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }

    // Borra y mira si borró algo: dos clics seguidos ya no dejan un estado
    // a medias, y los errores de la base ya no se ignoran.
    const { data: borrados, error: delError } = await supabase
      .from('favoritos')
      .delete()
      .eq('usuario_id', req.usuario.id)
      .eq('receta_id', receta_id)
      .select('receta_id');
    if (delError) throw delError;

    if (borrados && borrados.length > 0) {
      await retirar({ usuarioId: receta.usuario_id, actorId: req.usuario.id, tipo: 'favorito', recetaId: receta_id });
      return res.json({ success: true, message: 'Eliminado de favoritos', favorito: false, total: await contarFavoritos(receta_id) });
    }

    const { error: insError } = await supabase
      .from('favoritos')
      .upsert({ usuario_id: req.usuario.id, receta_id }, { onConflict: 'usuario_id,receta_id', ignoreDuplicates: true });
    if (insError) throw insError;
    await notificar({ usuarioId: receta.usuario_id, actorId: req.usuario.id, tipo: 'favorito', recetaId: receta_id });

    res.json({ success: true, message: 'Añadido a favoritos', favorito: true, total: await contarFavoritos(receta_id) });
  } catch (error) {
    serverError(res, 'Error al cambiar favorito', error);
  }
});

router.get('/check/:recetaId', authMiddleware, async (req, res) => {
  try {
    const recetaId = parseId(req.params.recetaId);
    if (!recetaId) return res.status(400).json({ success: false, message: 'Receta inválida' });
    const { data, error } = await getClient()
      .from('favoritos')
      .select('receta_id')
      .eq('usuario_id', req.usuario.id)
      .eq('receta_id', recetaId)
      .maybeSingle();
    if (error) throw error;
    res.json({ success: true, favorito: Boolean(data) });
  } catch (error) {
    serverError(res, 'Error al verificar favorito', error);
  }
});

module.exports = router;
