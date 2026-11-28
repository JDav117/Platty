const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const { getClient } = require('../../config/db');
const RecipesModel = require('../../models/recipes.model');
const { destroyFromCloudinary } = require('../../middlewares/upload');
const {
  registerAudit, orLiteral, serverError, parseId, buildPagination, cleanSearch,
} = require('../../utils/helpers');

router.get('/', isAdmin, async (req, res) => {
  try {
    const supabase = getClient();
    const { page, limit, offset } = buildPagination(req.query.page, req.query.limit || 20);
    const search = cleanSearch(req.query.search);

    let query = supabase
      .from('recetas_stats')
      .select('id, titulo, slug, categoria, creador_nombre, usuario_id, avg_rating, total_ratings, total_comentarios, total_favoritos, created_at', { count: 'exact' });

    if (search) {
      const patron = orLiteral(`%${search}%`);
      query = query.or(`titulo.ilike.${patron},creador_nombre.ilike.${patron}`);
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    res.json({
      success: true,
      data: data.map((r) => ({ ...r, avg_rating: Math.round(Number(r.avg_rating || 0) * 10) / 10 })),
      total: count || 0,
      page,
      limit,
    });
  } catch (error) {
    serverError(res, 'Error al obtener recetas', error);
  }
});

router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const recetaId = parseId(req.params.id);
    const receta = recetaId ? await RecipesModel.getOwnerId(recetaId) : null;
    if (!receta) return res.status(404).json({ success: false, message: 'Receta no encontrada' });

    // Antes las imágenes quedaban en Cloudinary al borrar desde el panel.
    const imagenes = await RecipesModel.getImagenes(recetaId);
    await RecipesModel.delete(recetaId);
    await destroyFromCloudinary(imagenes.map((img) => img.public_id));

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'DELETE', entidad: 'recetas', entidad_id: recetaId,
      detalles: { titulo: receta.titulo, autor_id: receta.usuario_id }, ip: req.ip,
    });

    res.json({ success: true, message: 'Receta eliminada' });
  } catch (error) {
    serverError(res, 'Error al eliminar receta', error);
  }
});

module.exports = router;
