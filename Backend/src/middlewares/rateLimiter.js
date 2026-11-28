const rateLimit = require('express-rate-limit');

const base = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
};

const QUINCE_MIN = 15 * 60 * 1000;

// Login, registro, OTP y recuperación: lo que un atacante intentaría a fuerza bruta.
const authLimiter = rateLimit({
  ...base,
  windowMs: QUINCE_MIN,
  limit: 10,
  message: { success: false, message: 'Demasiados intentos. Intenta de nuevo en 15 minutos' },
});

// El refresco compartía el tope de 10 del login: con varias pestañas abiertas,
// renovar la sesión dejaba al usuario bloqueado del login durante 15 minutos.
const refreshLimiter = rateLimit({
  ...base,
  windowMs: QUINCE_MIN,
  limit: 60,
  message: { success: false, message: 'Demasiadas renovaciones de sesión. Intenta más tarde' },
});

// Escrituras (crear recetas, comentar, calificar): frena el spam sin tocar la lectura.
const writeLimiter = rateLimit({
  ...base,
  windowMs: QUINCE_MIN,
  limit: 120,
  skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
  message: { success: false, message: 'Vas muy rápido. Espera unos minutos antes de seguir publicando' },
});

// 100 peticiones cada 15 minutos se agotaban navegando: cada pantalla de la
// SPA hace varias llamadas.
const apiLimiter = rateLimit({
  ...base,
  windowMs: QUINCE_MIN,
  limit: 1000,
  message: { success: false, message: 'Demasiadas peticiones. Intenta de nuevo en unos minutos' },
});

module.exports = { authLimiter, refreshLimiter, writeLimiter, apiLimiter };
