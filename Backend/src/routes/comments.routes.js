const express = require('express');
const router = express.Router();
const CommentsModel = require('../models/comments.model');
const RecipesModel = require('../models/recipes.model');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { writeLimiter } = require('../middlewares/rateLimiter');
const { commentSchema, commentUpdateSchema } = require('../validations/user.schema');
const { serverError, parseId, buildPagination } = require('../utils/helpers');
const { notificar } = require('../services/notifications.service');

router.get('/recipe/:recetaId', async (req, res) => {
  try {
    const recetaId = parseId(req.params.recetaId);
    if (!recetaId) return res.status(400).json({ success: false, message: 'Receta inválida' });
    const { page, limit } = buildPagination(req.query.page, req.query.limit || 10, 30);
    const result = await CommentsModel.findByReceta(recetaId, { page, limit });
    res.json({ success: true, ...result });
  } catch (error) {
    serverError(res, 'Error al obtener comentarios', error);
  }
});

router.post('/', authMiddleware, writeLimiter, validate(commentSchema), async (req, res) => {
  try {
    const { receta_id, contenido, parent_id } = req.body;

    const receta = await RecipesModel.getOwnerId(receta_id);
    if (!receta) {
      return res.status(404).json({ success: false, message: 'Receta no encontrada' });
    }

    let parentComment = null;
    if (parent_id) {
      parentComment = await CommentsModel.findById(parent_id);
      // Antes una respuesta podía colgarse de un comentario de otra receta.
      if (!parentComment || parentComment.receta_id !== receta_id) {
        return res.status(404).json({ success: false, message: 'Comentario padre no encontrado' });
      }
      if (parentComment.parent_id) {
        return res.status(400).json({ success: false, message: 'Solo se permite un nivel de anidación' });
      }
    }

    const comment = await CommentsModel.create({
      receta_id,
      usuario_id: req.usuario.id,
      contenido,
      parent_id: parent_id || null,
    });

    // Avisos: a quien escribió el comentario respondido y al dueño de la
    // receta (una sola vez si son la misma persona).
    const autorPadre = parentComment?.usuario_id;
    if (autorPadre) {
      await notificar({ usuarioId: autorPadre, actorId: req.usuario.id, tipo: 'respuesta', recetaId: receta_id, comentarioId: comment.id });
    }
    if (receta.usuario_id !== autorPadre) {
      await notificar({ usuarioId: receta.usuario_id, actorId: req.usuario.id, tipo: 'comentario', recetaId: receta_id, comentarioId: comment.id });
    }

    res.status(201).json({ success: true, message: 'Comentario creado', data: comment });
  } catch (error) {
    serverError(res, 'Error al crear comentario', error);
  }
});

router.put('/:id', authMiddleware, writeLimiter, validate(commentUpdateSchema), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const comentario = id ? await CommentsModel.findById(id) : null;
    if (!comentario) return res.status(404).json({ success: false, message: 'Comentario no encontrado' });
    if (comentario.usuario_id !== req.usuario.id) {
      return res.status(403).json({ success: false, message: 'No autorizado' });
    }

    const comment = await CommentsModel.update(id, req.body.contenido);
    res.json({ success: true, message: 'Comentario actualizado', data: comment });
  } catch (error) {
    serverError(res, 'Error al actualizar comentario', error);
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const comentario = id ? await CommentsModel.findById(id) : null;
    if (!comentario) return res.status(404).json({ success: false, message: 'Comentario no encontrado' });

    // Puede borrar el autor del comentario, el autor de la receta (moderar su
    // propia publicación) o un administrador.
    let autorizado = comentario.usuario_id === req.usuario.id || req.usuario.rol === 'admin';
    if (!autorizado) autorizado = await RecipesModel.isOwner(comentario.receta_id, req.usuario.id);
    if (!autorizado) return res.status(403).json({ success: false, message: 'No autorizado' });

    await CommentsModel.delete(id);
    res.json({ success: true, message: 'Comentario eliminado' });
  } catch (error) {
    serverError(res, 'Error al eliminar comentario', error);
  }
});

module.exports = router;
