const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const stats = require('../../services/stats.service');
const { generateMonthlyReportPDF } = require('../../utils/pdfGenerator');
const { generateMonthlyReportExcel } = require('../../utils/excelGenerator');
const { serverError } = require('../../utils/helpers');

router.get('/:mes/:anio', isAdmin, async (req, res) => {
  try {
    const mes = Number.parseInt(req.params.mes, 10);
    const anio = Number.parseInt(req.params.anio, 10);
    // Un mes 13 o un año 0 generaban fechas absurdas sin avisar.
    if (!(mes >= 1 && mes <= 12) || !(anio >= 2020 && anio <= 2100)) {
      return res.status(400).json({ success: false, message: 'Mes o año inválido' });
    }

    const inicio = new Date(Date.UTC(anio, mes - 1, 1)).toISOString();
    const fin = new Date(Date.UTC(anio, mes, 0, 23, 59, 59, 999)).toISOString();

    const [totales, nuevos, topRecetas, topUsuarios] = await Promise.all([
      stats.totales(),
      stats.nuevosEntre(inicio, fin),
      stats.topRecetas(5),
      stats.topCreadores(5),
    ]);

    const reportData = {
      mes,
      anio,
      usuarios: {
        total: totales.usuarios,
        nuevos: nuevos.usuarios,
        topUsuarios: topUsuarios.map((u) => ({ nombre_completo: `${u.nombre1} ${u.apellido1}`, total_recetas: u.total_recetas })),
      },
      recetas: { total: totales.recetas, nuevas: nuevos.recetas, topRecetas },
      comentarios: { total: totales.comentarios, nuevos: nuevos.comentarios },
    };

    const format = ['pdf', 'excel', 'xlsx', 'json'].includes(req.query.format) ? req.query.format : 'json';
    const nombre = `reporte-platty-${anio}-${String(mes).padStart(2, '0')}`;

    if (format === 'pdf') {
      const pdfBuffer = await generateMonthlyReportPDF(reportData);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombre}.pdf"`);
      return res.send(pdfBuffer);
    }

    // El frontend pedía format=xlsx y el backend solo reconocía "excel":
    // la descarga de Excel devolvía JSON con extensión .xlsx.
    if (format === 'excel' || format === 'xlsx') {
      const excelBuffer = await generateMonthlyReportExcel(reportData);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${nombre}.xlsx"`);
      return res.send(Buffer.from(excelBuffer));
    }

    res.json({ success: true, data: reportData });
  } catch (error) {
    serverError(res, 'Error al generar reporte', error);
  }
});

module.exports = router;
