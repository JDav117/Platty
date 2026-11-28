const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

const AuthModel = require('../models/auth.model');
const validate = require('../middlewares/validate');
const authMiddleware = require('../middlewares/auth');
const { authLimiter, refreshLimiter } = require('../middlewares/rateLimiter');
const {
  registerSchema, loginSchema, otpSchema, emailOnlySchema, refreshSchema, resetPasswordSchema,
} = require('../validations/auth.schema');
const { sendPasswordResetEmail, sendOtpEmail } = require('../utils/emailService');
const {
  generateTokens, verifyToken, generateOtp, generateResetToken, OTP_TTL_MS, RESET_TTL_MS, BCRYPT_ROUNDS,
} = require('../utils/tokens');
const otpGuard = require('../utils/otpGuard');
const { serverError } = require('../utils/helpers');

// Hash de referencia: se compara contra el cuando el email no existe, para que
// la respuesta tarde lo mismo que con una cuenta real y no delate cuales existen.
const HASH_FICTICIO = bcrypt.hashSync('platty-timing-equalizer', BCRYPT_ROUNDS);

const sessionUser = (user) => ({
  id: user.id,
  nombre1: user.nombre1,
  apellido1: user.apellido1,
  email: user.email,
  rol: user.rol,
  avatar_url: user.avatar_url || null,
  email_verified: Boolean(user.email_verified),
});

const enviarOtp = async (user) => {
  const otpCode = generateOtp();
  await AuthModel.setOtp(user.id, otpCode, new Date(Date.now() + OTP_TTL_MS).toISOString());
  otpGuard.reset(user.email);
  try {
    await sendOtpEmail(user.email, otpCode);
  } catch (emailErr) {
    console.error('Error enviando OTP:', emailErr.message);
  }
};

router.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  try {
    const existingUser = await AuthModel.findByEmail(req.body.email);
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'El email ya está registrado' });
    }

    const hashedPassword = await bcrypt.hash(req.body.contraseña, BCRYPT_ROUNDS);
    const user = await AuthModel.create({
      nombre1: req.body.nombre1,
      nombre2: req.body.nombre2 || null,
      apellido1: req.body.apellido1,
      apellido2: req.body.apellido2 || null,
      email: req.body.email,
      contraseña: hashedPassword,
      bio: req.body.bio || null,
      rol: 'usuario',
    });

    await enviarOtp(user);

    res.status(201).json({
      success: true,
      message: 'Usuario registrado. Revisa tu correo para verificar tu cuenta.',
      data: { ...sessionUser(user), email_verified: false },
    });
  } catch (error) {
    // Dos registros simultáneos con el mismo email: el índice único decide.
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'El email ya está registrado' });
    }
    serverError(res, 'Error al registrar usuario', error);
  }
});

router.post('/verify-otp', authLimiter, validate(otpSchema), async (req, res) => {
  const INVALIDO = { success: false, message: 'Código incorrecto o expirado' };
  try {
    const { email, code } = req.body;

    if (otpGuard.isExhausted(email)) {
      return res.status(429).json({
        success: false,
        message: 'Demasiados intentos con este código. Pide uno nuevo.',
        code: 'OTP_EXHAUSTED',
      });
    }

    const user = await AuthModel.findByEmail(email);
    // Un 404 aqui revelaba si el email estaba registrado. Un codigo que no
    // corresponde a ninguna cuenta se responde igual que un codigo equivocado.
    if (!user) return res.status(400).json(INVALIDO);

    if (user.email_verified) {
      return res.json({ success: true, message: 'El correo ya está verificado', alreadyVerified: true });
    }

    const result = await AuthModel.verifyOtp(user.id, code);
    if (!result.valid) {
      const { exhausted } = otpGuard.registerFailure(email);
      // Al quinto fallo el código deja de existir: adivinarlo ya no es posible.
      if (exhausted) await AuthModel.clearOtp(user.id);
      return res.status(400).json(INVALIDO);
    }

    otpGuard.reset(email);
    await AuthModel.markEmailVerified(user.id);
    const tokens = generateTokens(user);

    res.json({
      success: true,
      message: 'Correo verificado exitosamente',
      data: { ...sessionUser(user), email_verified: true },
      ...tokens,
    });
  } catch (error) {
    serverError(res, 'Error al verificar código', error);
  }
});

router.post('/resend-otp', authLimiter, validate(emailOnlySchema), async (req, res) => {
  // Misma respuesta exista o no la cuenta, igual que en /forgot-password.
  const MENSAJE_NEUTRO = 'Si la cuenta existe y está pendiente de verificar, te enviamos un código';
  try {
    const user = await AuthModel.findByEmail(req.body.email);
    if (user && !user.email_verified && user.is_active) await enviarOtp(user);
    res.json({ success: true, message: MENSAJE_NEUTRO });
  } catch (error) {
    serverError(res, 'Error al reenviar código', error);
  }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  const INVALIDAS = { success: false, message: 'Credenciales inválidas' };
  try {
    const user = await AuthModel.findByEmail(req.body.email);
    // Las cuentas creadas con Google guardan '' como contraseña: bcrypt
    // lanzaba "Invalid salt" y el login respondía 500 en lugar de 401.
    const hash = user?.contraseña && user.contraseña.startsWith('$2') ? user.contraseña : null;

    if (!user || !hash) {
      await bcrypt.compare(req.body.contraseña, HASH_FICTICIO);
      if (user && !hash) {
        return res.status(401).json({
          success: false,
          message: 'Esta cuenta se creó con Google. Inicia sesión con Google o recupera tu contraseña.',
          code: 'PASSWORD_NOT_SET',
        });
      }
      return res.status(401).json(INVALIDAS);
    }

    // La contraseña se comprueba antes que el estado: así un tercero no puede
    // saber si una cuenta está desactivada o sin verificar sin conocer la clave.
    const validPassword = await bcrypt.compare(req.body.contraseña, hash);
    if (!validPassword) return res.status(401).json(INVALIDAS);

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Cuenta desactivada. Contacta al soporte', code: 'ACCOUNT_DISABLED' });
    }

    if (!user.email_verified) {
      return res.status(403).json({
        success: false,
        message: 'Debes verificar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const tokens = generateTokens(user);
    res.json({ success: true, message: 'Inicio de sesión exitoso', data: sessionUser(user), ...tokens });
  } catch (error) {
    serverError(res, 'Error al iniciar sesión', error);
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await AuthModel.findWithPassword(req.usuario.id);
    const perfil = await AuthModel.findById(req.usuario.id);
    if (!perfil) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    }
    const { token_version, ...resto } = perfil;
    res.json({
      success: true,
      data: { ...resto, tiene_contraseña: Boolean(user?.contraseña && user.contraseña.startsWith('$2')) },
    });
  } catch (error) {
    serverError(res, 'Error al obtener usuario', error);
  }
});

router.post('/refresh', refreshLimiter, validate(refreshSchema), async (req, res) => {
  try {
    let decoded;
    try {
      decoded = verifyToken(req.body.refreshToken);
    } catch {
      return res.status(401).json({ success: false, message: 'Refresh token inválido o expirado', code: 'REFRESH_INVALID' });
    }
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ success: false, message: 'Token inválido', code: 'REFRESH_INVALID' });
    }

    const user = await AuthModel.findById(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'Usuario no encontrado o inactivo', code: 'REFRESH_INVALID' });
    }

    // El refresh token tambien carga su token_version: incrementarla
    // (cerrar sesiones, cambiar contraseña) tambien lo invalida a el.
    if ((decoded.token_version || 0) !== (user.token_version || 0)) {
      return res.status(401).json({ success: false, message: 'Sesión cerrada. Vuelve a iniciar sesión', code: 'TOKEN_REVOKED' });
    }

    res.json({ success: true, ...generateTokens(user) });
  } catch (error) {
    serverError(res, 'Error al renovar la sesión', error);
  }
});

router.post('/forgot-password', authLimiter, validate(emailOnlySchema), async (req, res) => {
  const MENSAJE_NEUTRO = 'Si el email existe, recibirás un enlace de recuperación';
  try {
    const user = await AuthModel.findByEmail(req.body.email);
    if (user && user.is_active) {
      const resetToken = generateResetToken();
      await AuthModel.setResetToken(user.id, resetToken, new Date(Date.now() + RESET_TTL_MS).toISOString());
      try {
        await sendPasswordResetEmail(user.email, resetToken);
      } catch (emailErr) {
        console.error('Error enviando email:', emailErr.message);
      }
    }
    res.json({ success: true, message: MENSAJE_NEUTRO });
  } catch (error) {
    serverError(res, 'Error al procesar solicitud', error);
  }
});

router.post('/reset-password', authLimiter, validate(resetPasswordSchema), async (req, res) => {
  try {
    const user = await AuthModel.findByResetToken(req.body.token);
    if (!user || !user.is_active || !user.reset_expires || new Date(user.reset_expires) < new Date()) {
      return res.status(400).json({ success: false, message: 'El enlace no es válido o ya expiró. Pide uno nuevo.' });
    }

    const hashedPassword = await bcrypt.hash(req.body.contraseña, BCRYPT_ROUNDS);
    await AuthModel.updatePassword(user.id, hashedPassword);
    await AuthModel.clearResetToken(user.id);
    // Quien recibió el enlace en su correo probó que el correo es suyo.
    await AuthModel.markEmailVerified(user.id);
    // Un reset de contraseña debe expulsar cualquier sesion que siguiera abierta.
    await AuthModel.incrementTokenVersion(user.id);

    res.json({ success: true, message: 'Contraseña restablecida. Ya puedes iniciar sesión.' });
  } catch (error) {
    serverError(res, 'Error al restablecer contraseña', error);
  }
});

module.exports = router;
