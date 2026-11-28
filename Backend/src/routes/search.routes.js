const express = require('express');
const router = express.Router();
const RecipesModel = require('../models/recipes.model');
const validate = require('../middlewares/validate');
const { listRecipesSchema } = require('../validations/recipe.schema');
const { serverError, buildPagination, cleanSearch } = require('../utils/helpers');

// Antes esta ruta duplicaba la consulta de /recipes y devolvía las recetas
// sin imágenes. Ahora es la misma consulta con los mismos filtros.
router.get('/', validate(listRecipesSchema, 'query'), async (req, res) => {
  try {
    const { page, limit } = buildPagination(req.query.page, req.query.limit || 12);
    const result = await RecipesModel.findAll({
      page,
      limit,
      search: cleanSearch(req.query.q || req.query.search),
      categoria_id: req.query.categoria_id || null,
      dificultad: req.query.dificultad,
      tiempo_max: req.query.tiempo_max,
      ordenar: req.query.ordenar,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    serverError(res, 'Error en la búsqueda', error);
  }
});

module.exports = router;
