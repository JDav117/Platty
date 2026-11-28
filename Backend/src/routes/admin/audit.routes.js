const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const { getClient } = require('../../config/db');
const { serverError, parseId, buildPagination } = require('../../utils/helpers');

const ACCIONES = ['CREATE', 'UPDATE', 'DELETE'];
const ENTIDADES = ['usuarios', 'recetas', 'categorias'];
const esFecha = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

router.get('/', isAdmin, async (req, res) => {
  try {
    const supabase = getClient();
    const { page, limit, offset } = buildPagination(req.query.page, req.query.limit || 30);
    const { accion, entidad, usuario_id, desde, hasta } = req.query;

    let query = supabase.from('auditoria').select('*', { count: 'exact' });

    // Solo valores conocidos llegan a la consulta.
    if (ACCIONES.includes(accion)) query = query.eq('accion', accion);
    if (ENTIDADES.includes(entidad)) query = query.eq('entidad', entidad);
    if (parseId(usuario_id)) query = query.eq('usuario_id', parseId(usuario_id));
    if (esFecha(desde)) query = query.gte('created_at', new Date(desde).toISOString());
    if (esFecha(hasta)) query = query.lte('created_at', new Date(hasta).toISOString());

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    const userIds = [...new Set(data.map((a) => a.usuario_id).filter(Boolean))];
    const userMap = {};
    if (userIds.length > 0) {
      const { data: users, error: uError } = await supabase
        .from('usuarios')
        .select('id, nombre1, apellido1, email')
        .in('id', userIds);
      if (uError) throw uError;
      (users || []).forEach((u) => { userMap[u.id] = u; });
    }

    const enrichedData = data.map((a) => ({
      ...a,
      usuario_nombre: userMap[a.usuario_id]
        ? `${userMap[a.usuario_id].nombre1} ${userMap[a.usuario_id].apellido1}`
        : 'Sistema',
    }));

    res.json({ success: true, data: enrichedData, total: count || 0, page, limit });
  } catch (error) {
    serverError(res, 'Error al obtener auditoría', error);
  }
});

module.exports = router;
