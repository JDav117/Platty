const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const stats = require('../../services/stats.service');
const { serverError } = require('../../utils/helpers');

router.get('/', isAdmin, async (req, res) => {
  try {
    const inicioMes = new Date();
    inicioMes.setDate(1);
    inicioMes.setHours(0, 0, 0, 0);

    const [totales, esteMes, usuariosPorMes, recetasPorMes, topRecetas, topUsuarios] = await Promise.all([
      stats.totales(),
      stats.nuevosEntre(inicioMes.toISOString(), new Date().toISOString()),
      stats.serieMensual('usuarios'),
      stats.serieMensual('recetas'),
      stats.topRecetas(5),
      stats.topCreadores(5),
    ]);

    res.json({
      success: true,
      data: {
        resumen: {
          totalUsuarios: totales.usuarios,
          totalRecetas: totales.recetas,
          totalComentarios: totales.comentarios,
          totalCategorias: totales.categorias,
          totalCalificaciones: totales.calificaciones,
          totalFavoritos: totales.favoritos,
        },
        esteMes,
        graficas: { usuariosPorMes, recetasPorMes },
        topRecetas,
        topUsuarios,
      },
    });
  } catch (error) {
    serverError(res, 'Error al obtener datos del dashboard', error);
  }
});

module.exports = router;
