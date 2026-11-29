const express = require('express');
const Joi = require('joi');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { getClient } = require('../config/db');
const { serverError } = require('../utils/helpers');

router.use(authMiddleware);

const contarNoLeidas = async (usuarioId) => {
  const { count, error } = await getClient()
    .from('notificaciones')
    .select('*', { count: 'exact', head: true })
    .eq('usuario_id', usuarioId)
    .eq('leida', false);
  if (error) throw error;
  return count || 0;
};

// Las últimas notificaciones con el nombre y la foto de quien actuó y el
// título de la receta, listas para mostrar.
router.get('/', async (req, res) => {
  try {
    const supabase = getClient();
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const { data, error } = await supabase
      .from('notificaciones')
      .select('id, actor_id, tipo, receta_id, comentario_id, puntaje, leida, created_at')
      .eq('usuario_id', req.usuario.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;

    const actorIds = [...new Set(data.map((n) => n.actor_id))];
    const recetaIds = [...new Set(data.map((n) => n.receta_id).filter(Boolean))];
    const [actores, recetas] = await Promise.all([
      actorIds.length ? supabase.from('usuarios').select('id, nombre1, apellido1, avatar_url').in('id', actorIds) : { data: [] },
      recetaIds.length ? supabase.from('recetas').select('id, titulo, slug').in('id', recetaIds) : { data: [] },
    ]);
    if (actores.error) throw actores.error;
    if (recetas.error) throw recetas.error;
    const actorPorId = Object.fromEntries(actores.data.map((u) => [u.id, u]));
    const recetaPorId = Object.fromEntries(recetas.data.map((r) => [r.id, r]));

    res.json({
      success: true,
      data: data.map((n) => ({
        ...n,
        actor: actorPorId[n.actor_id] || null,
        receta: n.receta_id ? recetaPorId[n.receta_id] || null : null,
      })),
      no_leidas: await contarNoLeidas(req.usuario.id),
    });
  } catch (error) {
    serverError(res, 'Error al obtener notificaciones', error);
  }
});

// Solo el número, para la campana: se consulta cada minuto.
router.get('/no-leidas', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, total: await contarNoLeidas(req.usuario.id) });
  } catch (error) {
    serverError(res, 'Error al contar notificaciones', error);
  }
});

// Marca como leídas las indicadas, o todas si no se indican.
const leidasSchema = Joi.object({
  ids: Joi.array().items(Joi.number().integer().positive()).max(100).unique(),
});

router.patch('/leidas', validate(leidasSchema), async (req, res) => {
  try {
    let query = getClient().from('notificaciones').update({ leida: true })
      .eq('usuario_id', req.usuario.id).eq('leida', false);
    if (req.body.ids?.length) query = query.in('id', req.body.ids);
    const { error } = await query;
    if (error) throw error;
    res.json({ success: true, no_leidas: await contarNoLeidas(req.usuario.id) });
  } catch (error) {
    serverError(res, 'Error al marcar notificaciones', error);
  }
});

module.exports = router;
