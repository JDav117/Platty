const { getClient } = require('../config/db');
const { verifyToken } = require('../utils/tokens');

const readBearer = (req) => {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (!/^Bearer$/i.test(scheme) || !token) return null;
  return token;
};

// Resuelve el usuario de un token o explica por qué no. No responde: así lo
// comparten el middleware estricto y el opcional.
const resolveSession = async (token) => {
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return { status: 401, body: { success: false, message: 'Token expirado', code: 'TOKEN_EXPIRED' } };
    }
    return { status: 401, body: { success: false, message: 'Token inválido o expirado' } };
  }

  // Un token de refresco está firmado con la misma clave, así que sin esta
  // comprobación servía también como token de acceso.
  if (decoded.type === 'refresh' || !decoded.id) {
    return { status: 401, body: { success: false, message: 'Token inválido' } };
  }

  // Un JWT no se puede revocar por sí solo: hay que contrastar contra la BD
  // el token_version con el que se emitió y el estado de la cuenta.
  const { data: usuario, error } = await getClient()
    .from('usuarios')
    .select('id, email, rol, is_active, token_version')
    .eq('id', decoded.id)
    .maybeSingle();

  if (error) throw error;
  if (!usuario) return { status: 401, body: { success: false, message: 'Usuario no encontrado' } };
  if (!usuario.is_active) {
    return { status: 403, body: { success: false, message: 'Cuenta desactivada. Contacta al soporte', code: 'ACCOUNT_DISABLED' } };
  }
  if ((decoded.token_version || 0) !== (usuario.token_version || 0)) {
    return { status: 401, body: { success: false, message: 'Sesión cerrada. Vuelve a iniciar sesión', code: 'TOKEN_REVOKED' } };
  }

  // El rol sale de la BD, no del token: un cambio de rol surte efecto sin
  // esperar a que expire el JWT.
  return {
    usuario: {
      id: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      token_version: usuario.token_version,
    },
  };
};

const authMiddleware = async (req, res, next) => {
  const token = readBearer(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token proporcionado' });
  }
  try {
    const result = await resolveSession(token);
    if (!result.usuario) return res.status(result.status).json(result.body);
    req.usuario = result.usuario;
    next();
  } catch (err) {
    console.error('Error validando sesión:', err.message);
    return res.status(500).json({ success: false, message: 'Error al validar la sesión' });
  }
};

// Para rutas públicas que se personalizan si hay sesión (el detalle de una
// receta devuelve tu calificación y si la guardaste). Un token inválido no
// bloquea: la ruta responde como a un visitante.
const optionalAuth = async (req, res, next) => {
  const token = readBearer(req);
  if (!token) return next();
  try {
    const result = await resolveSession(token);
    if (result.usuario) req.usuario = result.usuario;
  } catch (err) {
    console.error('Error validando sesión opcional:', err.message);
  }
  next();
};

module.exports = authMiddleware;
module.exports.optionalAuth = optionalAuth;
