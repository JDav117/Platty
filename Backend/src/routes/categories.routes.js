const express = require('express');
const router = express.Router();
const { getClient } = require('../config/db');
const { serverError, parseId } = require('../utils/helpers');

// Cada categoría trae cuántas recetas tiene: el explorador la usa para
// mostrar los filtros con contenido primero.
router.get('/', async (req, res) => {
  try {
    const supabase = getClient();
    const [{ data, error }, { data: recetas, error: rError }] = await Promise.all([
      supabase.from('categorias').select('id, nombre, slug, descripcion, imagen_url').order('nombre', { ascending: true }),
      supabase.from('recetas').select('categoria_id'),
    ]);
    if (error) throw error;
    if (rError) throw rError;

    const conteo = {};
    (recetas || []).forEach((r) => { if (r.categoria_id) conteo[r.categoria_id] = (conteo[r.categoria_id] || 0) + 1; });

    res.set('Cache-Control', 'public, max-age=60');
    res.json({ success: true, data: data.map((c) => ({ ...c, total_recetas: conteo[c.id] || 0 })) });
  } catch (error) {
    serverError(res, 'Error al obtener categorías', error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    const { data, error } = await getClient().from('categorias').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    res.json({ success: true, data });
  } catch (error) {
    serverError(res, 'Error al obtener categoría', error);
  }
});

module.exports = router;
