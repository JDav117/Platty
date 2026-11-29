const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

const AuthModel = require('../models/auth.model');
const RecipesModel = require('../models/recipes.model');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { authLimiter, writeLimiter } = require('../middlewares/rateLimiter');
const { changePasswordSchema, deleteAccountSchema } = require('../validations/auth.schema');
const { updateProfileSchema } = require('../validations/user.schema');
const {
  uploadToCloudinary, destroyFromCloudinary, uploadSingleImage, withUpload,
} = require('../middlewares/upload');
const { generateTokens, generateOtp, OTP_TTL_MS, BCRYPT_ROUNDS } = require('../utils/tokens');
const { sendOtpEmail } = require('../utils/emailService');
const { serverError, parseId } = require('../utils/helpers');
const { getClient } = require('../config/db');
const { notificar, retirar } = require('../services/notifications.service');

const { optionalAuth } = authMiddleware;

// Seguidores y seguidos de un usuario, y si quien mira ya lo sigue.
const datosDeSeguimiento = async (id, viewerId) => {
  const supabase = getClient();
  const contar = (col) => supabase.from('seguidores').select('*', { count: 'exact', head: true }).eq(col, id);
  const [seguidores, siguiendo, mio] = await Promise.all([
    contar('seguido_id'),
    contar('seguidor_id'),
    viewerId && viewerId !== id
      ? supabase.from('seguidores').select('seguido_id').eq('seguidor_id', viewerId).eq('seguido_id', id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  for (const r of [seguidores, siguiendo, mio]) if (r.error) throw r.error;
  return { seguidores: seguidores.count || 0, siguiendo: siguiendo.count || 0, lo_sigo: Boolean(mio.data) };
};

const tienePassword = (user) => Boolean(user?.contraseña && user.contraseña.startsWith('$2'));

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await AuthModel.findById(req.usuario.id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    const conPass = await AuthModel.findWithPassword(req.usuario.id);
    const { token_version, ...perfil } = user;
    res.json({ success: true, data: { ...perfil, tiene_contraseña: tienePassword(conPass) } });
  } catch (error) {
    serverError(res, 'Error al obtener perfil', error);
  }
});

router.put('/profile', authMiddleware, writeLimiter, validate(updateProfileSchema), async (req, res) => {
  try {
    const updateData = {};
    ['nombre1', 'nombre2', 'apellido1', 'apellido2', 'bio', 'email'].forEach((f) => {
      if (req.body[f] !== undefined) updateData[f] = req.body[f] === '' ? null : req.body[f];
    });

    const actual = await AuthModel.findById(req.usuario.id);
    if (!actual) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    const cambiaEmail = Boolean(updateData.email) && updateData.email !== actual.email.toLowerCase();

    if (cambiaEmail) {
      const existing = await AuthModel.findByEmail(updateData.email);
      if (existing && existing.id !== req.usuario.id) {
        return res.status(409).json({ success: false, message: 'El email ya está en uso' });
      }
      // El correo nuevo todavía no está probado: sin reiniciar la verificación,
      // bastaba con registrarse desde un dominio permitido y luego mudarse.
      updateData.email_verified = false;
    } else {
      delete updateData.email;
    }

    const user = await AuthModel.update(req.usuario.id, updateData);
    const { token_version, ...perfil } = user;

    if (cambiaEmail) {
      const otpCode = generateOtp();
      await AuthModel.setOtp(user.id, otpCode, new Date(Date.now() + OTP_TTL_MS).toISOString());
      try {
        await sendOtpEmail(user.email, otpCode);
      } catch (emailErr) {
        console.error('Error enviando OTP:', emailErr.message);
      }
      return res.json({
        success: true,
        message: 'Perfil actualizado. Verifica tu nuevo correo con el código que te enviamos.',
        emailVerificationRequired: true,
        data: perfil,
      });
    }

    res.json({ success: true, message: 'Perfil actualizado', data: perfil });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ success: false, message: 'El email ya está en uso' });
    serverError(res, 'Error al actualizar perfil', error);
  }
});

router.put('/avatar', authMiddleware, writeLimiter, withUpload(uploadSingleImage), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No se proporcionó imagen' });

    // Un public_id fijo por usuario: cada avatar nuevo reemplaza al anterior
    // en Cloudinary en vez de dejar huérfanos.
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'yum_yum/avatars',
      public_id: `user_${req.usuario.id}`,
      overwrite: true,
      invalidate: true,
      transformation: { width: 400, height: 400, crop: 'fill', gravity: 'face', quality: 'auto', fetch_format: 'auto' },
    });

    const user = await AuthModel.update(req.usuario.id, { avatar_url: result.secure_url });
    res.json({ success: true, message: 'Avatar actualizado', data: { avatar_url: user.avatar_url } });
  } catch (error) {
    serverError(res, 'Error al subir avatar', error);
  }
});

router.put('/password', authMiddleware, authLimiter, validate(changePasswordSchema), async (req, res) => {
  try {
    const user = await AuthModel.findWithPassword(req.usuario.id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    // Una cuenta creada con Google no tiene contraseña: puede fijar una sin
    // conocer la "actual". Si la tiene, hay que darla.
    if (tienePassword(user)) {
      if (!req.body.contraseñaActual) {
        return res.status(400).json({ success: false, message: 'Escribe tu contraseña actual' });
      }
      const validPassword = await bcrypt.compare(req.body.contraseñaActual, user.contraseña);
      if (!validPassword) {
        return res.status(400).json({ success: false, message: 'La contraseña actual es incorrecta' });
      }
    }

    const hashedPassword = await bcrypt.hash(req.body.nuevaContraseña, BCRYPT_ROUNDS);
    await AuthModel.updatePassword(req.usuario.id, hashedPassword);

    // Cambiar la contraseña cierra las demás sesiones. Se reemiten tokens para
    // no expulsar al dispositivo desde el que se hizo el cambio.
    await AuthModel.incrementTokenVersion(req.usuario.id);
    const actualizado = await AuthModel.findById(req.usuario.id);

    res.json({ success: true, message: 'Contraseña actualizada', ...generateTokens(actualizado) });
  } catch (error) {
    serverError(res, 'Error al cambiar contraseña', error);
  }
});

router.post('/close-sessions', authMiddleware, async (req, res) => {
  try {
    await AuthModel.incrementTokenVersion(req.usuario.id);
    // El incremento invalida también el token de este dispositivo, así que se
    // reemite: "cerrar en otros dispositivos" no debe cerrar el actual.
    const actualizado = await AuthModel.findById(req.usuario.id);
    res.json({ success: true, message: 'Sesiones cerradas en otros dispositivos', ...generateTokens(actualizado) });
  } catch (error) {
    serverError(res, 'Error al cerrar sesiones', error);
  }
});

router.post('/deactivate', authMiddleware, async (req, res) => {
  try {
    await AuthModel.deactivate(req.usuario.id);
    // Invalida también los tokens de refresco ya emitidos.
    await AuthModel.incrementTokenVersion(req.usuario.id);
    res.json({ success: true, message: 'Cuenta desactivada exitosamente' });
  } catch (error) {
    serverError(res, 'Error al desactivar cuenta', error);
  }
});

router.delete('/account', authMiddleware, authLimiter, validate(deleteAccountSchema), async (req, res) => {
  try {
    const user = await AuthModel.findWithPassword(req.usuario.id);
    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    if (tienePassword(user)) {
      if (!req.body.contraseña) {
        return res.status(400).json({ success: false, message: 'Debes proporcionar tu contraseña para eliminar la cuenta' });
      }
      const validPassword = await bcrypt.compare(req.body.contraseña, user.contraseña);
      if (!validPassword) return res.status(400).json({ success: false, message: 'Contraseña incorrecta' });
    }

    // Las fotos de sus recetas se borran de Cloudinary: el borrado en cascada
    // de la base no llega hasta allí y quedaban archivos huérfanos.
    const { data: recetas } = await getClient().from('recetas').select('id').eq('usuario_id', req.usuario.id);
    const imagenes = await RecipesModel.getImagenesDeRecetas((recetas || []).map((r) => r.id));

    await AuthModel.hardDelete(req.usuario.id);
    await destroyFromCloudinary([...imagenes.map((i) => i.public_id), `yum_yum/avatars/user_${req.usuario.id}`]);

    res.json({ success: true, message: 'Cuenta eliminada definitivamente' });
  } catch (error) {
    serverError(res, 'Error al eliminar cuenta', error);
  }
});

// Perfil público: lo que cualquiera ve al abrir el perfil de un cocinero.
// Antes /perfil/:id mostraba una pantalla vacía porque no existía esta ruta.
router.get('/:id/public', optionalAuth, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    const perfil = await AuthModel.findPublicProfile(id);
    if (!perfil) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    const [stats, seguimiento] = await Promise.all([
      RecipesModel.getUserStats(id),
      datosDeSeguimiento(id, req.usuario?.id),
    ]);
    res.json({ success: true, data: { ...perfil, stats: { ...stats, seguidores: seguimiento.seguidores, siguiendo: seguimiento.siguiendo }, lo_sigo: seguimiento.lo_sigo } });
  } catch (error) {
    serverError(res, 'Error al obtener perfil', error);
  }
});

// Seguir o dejar de seguir a un cocinero (alterna).
router.post('/:id/seguir', authMiddleware, writeLimiter, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    if (id === req.usuario.id) return res.status(400).json({ success: false, message: 'No puedes seguirte a ti mismo' });
    if (!(await AuthModel.findPublicProfile(id))) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });

    const supabase = getClient();
    const { data: borrados, error: delErr } = await supabase
      .from('seguidores').delete().eq('seguidor_id', req.usuario.id).eq('seguido_id', id).select('seguido_id');
    if (delErr) throw delErr;

    let siguiendo = false;
    if (borrados && borrados.length) {
      await retirar({ usuarioId: id, actorId: req.usuario.id, tipo: 'seguidor' });
    } else {
      const { error: insErr } = await supabase
        .from('seguidores')
        .upsert({ seguidor_id: req.usuario.id, seguido_id: id }, { onConflict: 'seguidor_id,seguido_id', ignoreDuplicates: true });
      if (insErr) throw insErr;
      siguiendo = true;
      await notificar({ usuarioId: id, actorId: req.usuario.id, tipo: 'seguidor' });
    }
    const { seguidores } = await datosDeSeguimiento(id);
    res.json({ success: true, message: siguiendo ? 'Ahora lo sigues' : 'Dejaste de seguirlo', siguiendo, seguidores });
  } catch (error) {
    serverError(res, 'Error al seguir', error);
  }
});

module.exports = router;
