const express = require('express');
const router = express.Router();
const isAdmin = require('../../middlewares/isAdmin');
const validate = require('../../middlewares/validate');
const { roleSchema, statusSchema } = require('../../validations/user.schema');
const { getClient } = require('../../config/db');
const AuthModel = require('../../models/auth.model');
const RecipesModel = require('../../models/recipes.model');
const { destroyFromCloudinary } = require('../../middlewares/upload');
const {
  registerAudit, serverError, parseId, buildPagination, cleanSearch, orLiteral,
} = require('../../utils/helpers');

const CAMPOS = 'id, nombre1, nombre2, apellido1, apellido2, email, bio, avatar_url, rol, is_active, email_verified, created_at';

router.get('/', isAdmin, async (req, res) => {
  try {
    const supabase = getClient();
    const { page, limit, offset } = buildPagination(req.query.page, req.query.limit || 20);
    const search = cleanSearch(req.query.search);

    let query = supabase.from('usuarios').select(CAMPOS, { count: 'exact' });

    // El texto iba sin escapar dentro de .or(): una coma o un paréntesis en
    // la búsqueda inyectaba condiciones nuevas en el filtro de PostgREST.
    if (search) {
      const patron = orLiteral(`%${search}%`);
      query = query.or(`nombre1.ilike.${patron},apellido1.ilike.${patron},email.ilike.${patron}`);
    }
    if (['usuario', 'admin'].includes(req.query.rol)) query = query.eq('rol', req.query.rol);
    if (req.query.estado === 'activos') query = query.eq('is_active', true);
    if (req.query.estado === 'inactivos') query = query.eq('is_active', false);

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    res.json({ success: true, data, total: count || 0, page, limit });
  } catch (error) {
    serverError(res, 'Error al obtener usuarios', error);
  }
});

router.get('/:id', isAdmin, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    const { data, error } = await getClient()
      .from('usuarios')
      .select(`${CAMPOS}, updated_at`)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    res.json({ success: true, data: { ...data, stats: await RecipesModel.getUserStats(id) } });
  } catch (error) {
    serverError(res, 'Error al obtener usuario', error);
  }
});

router.put('/:id/rol', isAdmin, validate(roleSchema), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    // Un administrador que se quita el rol a sí mismo podía dejar la
    // plataforma sin nadie capaz de administrarla.
    if (id === req.usuario.id) {
      return res.status(400).json({ success: false, message: 'No puedes cambiar tu propio rol' });
    }

    const { rol } = req.body;
    const { data, error } = await getClient()
      .from('usuarios')
      .update({ rol, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select(CAMPOS)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'UPDATE', entidad: 'usuarios', entidad_id: id,
      detalles: { nuevo_rol: rol, email: data.email }, ip: req.ip,
    });

    res.json({ success: true, message: 'Rol actualizado', data });
  } catch (error) {
    serverError(res, 'Error al actualizar rol', error);
  }
});

// Activar o desactivar una cuenta. La tabla mostraba el estado pero no había
// forma de cambiarlo sin borrar al usuario.
router.put('/:id/estado', isAdmin, validate(statusSchema), async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    if (id === req.usuario.id) {
      return res.status(400).json({ success: false, message: 'No puedes desactivar tu propia cuenta desde aquí' });
    }
    const existe = await AuthModel.findById(id);
    if (!existe) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    await AuthModel.setActive(id, req.body.is_active);
    // Desactivar cierra en el acto todas sus sesiones.
    if (!req.body.is_active) await AuthModel.incrementTokenVersion(id);

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'UPDATE', entidad: 'usuarios', entidad_id: id,
      detalles: { is_active: req.body.is_active, email: existe.email }, ip: req.ip,
    });

    res.json({ success: true, message: req.body.is_active ? 'Cuenta activada' : 'Cuenta desactivada' });
  } catch (error) {
    serverError(res, 'Error al cambiar el estado', error);
  }
});

router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    if (id === req.usuario.id) {
      return res.status(400).json({ success: false, message: 'No puedes eliminarte a ti mismo' });
    }

    const existe = await AuthModel.findById(id);
    if (!existe) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    const { data: recetas } = await getClient().from('recetas').select('id').eq('usuario_id', id);
    const imagenes = await RecipesModel.getImagenesDeRecetas((recetas || []).map((r) => r.id));

    await AuthModel.hardDelete(id);
    await destroyFromCloudinary([...imagenes.map((i) => i.public_id), `yum_yum/avatars/user_${id}`]);

    registerAudit(getClient(), {
      usuario_id: req.usuario.id, accion: 'DELETE', entidad: 'usuarios', entidad_id: id,
      detalles: { email: existe.email, recetas: (recetas || []).length }, ip: req.ip,
    });

    res.json({ success: true, message: 'Usuario eliminado' });
  } catch (error) {
    serverError(res, 'Error al eliminar usuario', error);
  }
});

module.exports = router;
