const jwt = require('jsonwebtoken');
const crypto = require('crypto');
require('dotenv').config();

const SECRET_KEY = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

// Ambos tokens llevan el token_version con el que fueron emitidos. El
// middleware de auth lo contrasta contra la BD, así que incrementarlo
// (cerrar sesiones, cambiar contraseña, desactivar cuenta) invalida de
// inmediato los tokens ya repartidos, incluido el de refresco.
const generateTokens = (user) => {
  const version = user.token_version || 0;

  const token = jwt.sign(
    { id: user.id, email: user.email, rol: user.rol, token_version: version },
    SECRET_KEY,
    { expiresIn: JWT_EXPIRES_IN, algorithm: 'HS256' }
  );

  const refreshToken = jwt.sign(
    { id: user.id, type: 'refresh', token_version: version },
    SECRET_KEY,
    { expiresIn: REFRESH_EXPIRES_IN, algorithm: 'HS256' }
  );

  return { token, refreshToken };
};

// Fija el algoritmo al verificar: sin la lista, una librería mal configurada
// podría aceptar un token con "alg" elegido por quien lo fabrica.
const verifyToken = (token) => jwt.verify(token, SECRET_KEY, { algorithms: ['HS256'] });

// Math.random no es criptográficamente seguro: un OTP de 6 dígitos generado
// así es predecible para quien logre inferir el estado del PRNG.
const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const OTP_TTL_MS = 10 * 60 * 1000;
// Coste de bcrypt: 12 rondas son ~250 ms por hash en un servidor actual.
const BCRYPT_ROUNDS = 12;
const RESET_TTL_MS = 60 * 60 * 1000;

// El token de recuperación viaja por correo; en la base solo queda su hash.
// Con la tabla filtrada, un token guardado en claro servía para tomar cualquier
// cuenta con un reset pendiente.
const hashToken = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const generateResetToken = () => crypto.randomBytes(32).toString('hex');

// Comparación en tiempo constante para códigos cortos (OTP).
const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
};

module.exports = {
  generateTokens,
  verifyToken,
  generateOtp,
  generateResetToken,
  hashToken,
  safeEqual,
  OTP_TTL_MS,
  RESET_TTL_MS,
  BCRYPT_ROUNDS,
};
