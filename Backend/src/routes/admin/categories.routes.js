const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const validate = require('../../middlewares/validate');
const { categorySchema } = require('../../validations/recipe.schema');
const { getClient } = require('../../config/db');
const { generateSlug } = require('../../utils/generateSlug');
const { registerAudit, serverError, parseId } = require('../../utils/helpers');

const DUPLICADA = { success: false, message: 'Ya existe una categoría con ese nombre' };

router.get('/', isAdmin, async (req, res) => {
  try {
    const supabase = getClient();
    const [{ data, error }, { data: recetas, error: rError }] = await Promise.all([
      supabase.from('categorias').select('*').order('nombre', { ascending: true }),
      supabase.from('recetas').select('categoria_id'),
    ]);
    if (error) throw error;
    if (rError) throw rError;
    const conteo = {};
    (recetas || []).forEach((r) => { if (r.categoria_id) conteo[r.categoria_id] = (conteo[r.categoria_id] || 0) + 1; });
    res.json({ success: true, data: data.map((c) => ({ ...c, total_recetas: conteo[c.id] || 0 })) });
  } catch (error) {
    serverError(res, 'Error al obtener categorías', error);
  }
});

router.post('/', isAdmin, validate(categorySchema), async (req, res) => {
  try {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('categorias')
      .insert({ nombre: req.body.nombre, descripcion: req.body.descripcion || null, slug: generateSlug(req.body.nombre) })
      .select()
      .single();
    if (error) {
      if (error.code === '23505') return res.status(409).json(DUPLICADA);
      throw error;
    }

    registerAudit(supabase, {
      usuario_id: req.usuario.id, accion: 'CREATE', entidad: 'categorias', entidad_id: data.id,
      detalles: { nombre: data.nombre }, ip: req.ip,
    });

    res.status(201).json({ success: true, message: 'Categoría creada', data });
  } catch (error) {
    serverError(res, 'Error al crear categoría', error);
  }
});

router.put('/:id', isAdmin, validate(categorySchema), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    const supabase = getClient();
    const { data, error } = await supabase
      .from('categorias')
      .update({ nombre: req.body.nombre, descripcion: req.body.descripcion || null, slug: generateSlug(req.body.nombre) })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) {
      if (error.code === '23505') return res.status(409).json(DUPLICADA);
      throw error;
    }
    if (!data) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });

    registerAudit(supabase, {
      usuario_id: req.usuario.id, accion: 'UPDATE', entidad: 'categorias', entidad_id: id,
      detalles: { nombre: data.nombre }, ip: req.ip,
    });

    res.json({ success: true, message: 'Categoría actualizada', data });
  } catch (error) {
    serverError(res, 'Error al actualizar categoría', error);
  }
});

router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });
    const supabase = getClient();
    // Antes el error de la base se ignoraba y la respuesta decía "eliminada"
    // aunque no se hubiera borrado nada.
    const { data, error } = await supabase.from('categorias').delete().eq('id', id).select('id, nombre');
    if (error) throw error;
    if (!data || data.length === 0) return res.status(404).json({ success: false, message: 'Categoría no encontrada' });

    registerAudit(supabase, {
      usuario_id: req.usuario.id, accion: 'DELETE', entidad: 'categorias', entidad_id: id,
      detalles: { nombre: data[0].nombre }, ip: req.ip,
    });

    res.json({ success: true, message: 'Categoría eliminada' });
  } catch (error) {
    serverError(res, 'Error al eliminar categoría', error);
  }
});

module.exports = router;
