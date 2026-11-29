const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { writeLimiter } = require('../middlewares/rateLimiter');
const { ratingSchema } = require('../validations/user.schema');
const RecipesModel = require('../models/recipes.model');
const { getClient } = require('../config/db');
const { serverError, parseId } = require('../utils/helpers');
const { notificar } = require('../services/notifications.service');

const resumen = async (recetaId) => {
  const { data, error } = await getClient().from('ratings').select('puntaje').eq('receta_id', recetaId);
  if (error) throw error;
  const total = data.length;
  const avg = total > 0 ? data.reduce((sum, r) => sum + r.puntaje, 0) / total : 0;
  const distribucion = [1, 2, 3, 4, 5].map((p) => data.filter((r) => r.puntaje === p).length);
  return { avg_rating: Math.round(avg * 10) / 10, total_ratings: total, distribucion };
};

router.post('/', authMiddleware, writeLimiter, validate(ratingSchema), async (req, res) => {
  try {
    const { receta_id, puntaje } = req.body;

    const receta = await RecipesModel.getOwnerId(receta_id);
    if (!receta) return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    // Calificar tu propia receta inflaba su promedio.
    if (receta.usuario_id === req.usuario.id) {
      return res.status(400).json({ success: false, message: 'No puedes calificar tu propia receta' });
    }

    // Un upsert sobre la clave (usuario_id, receta_id): dos clics rápidos ya
    // no chocan con la clave primaria entre el SELECT y el INSERT.
    const { data, error } = await getClient()
      .from('ratings')
      .upsert({ usuario_id: req.usuario.id, receta_id, puntaje }, { onConflict: 'usuario_id,receta_id' })
      .select()
      .single();
    if (error) throw error;

    await notificar({ usuarioId: receta.usuario_id, actorId: req.usuario.id, tipo: 'calificacion', recetaId: receta_id, puntaje });

    res.json({ success: true, message: 'Calificación registrada', data, resumen: await resumen(receta_id) });
  } catch (error) {
    serverError(res, 'Error al calificar', error);
  }
});

router.get('/:recetaId', async (req, res) => {
  try {
    const recetaId = parseId(req.params.recetaId);
    if (!recetaId) return res.status(400).json({ success: false, message: 'Receta inválida' });
    res.json({ success: true, data: await resumen(recetaId) });
  } catch (error) {
    serverError(res, 'Error al obtener calificaciones', error);
  }
});

module.exports = router;
