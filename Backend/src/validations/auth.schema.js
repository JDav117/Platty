const Joi = require('joi');
const { emailBase, emailPermitido } = require('./email');

// bcrypt ignora todo lo que pase de 72 bytes: dos contraseñas que compartan
// esos primeros 72 bytes serían la misma. Se limita en bytes, no en
// caracteres, porque una tilde ocupa dos.
const password = Joi.string()
  .min(8)
  .max(128)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, 'utf8') > 72) {
      return helpers.message('La contraseña es demasiado larga (máximo 72 bytes)');
    }
    if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(value) || !/\d/.test(value)) {
      return helpers.message('La contraseña debe combinar letras y números');
    }
    return value;
  })
  .messages({
    'string.min': 'La contraseña debe tener al menos 8 caracteres',
    'string.empty': 'La contraseña es requerida',
    'any.required': 'La contraseña es requerida',
  });

const nombre = (label) => Joi.string().trim().min(2).max(100).messages({
  'string.min': `${label} debe tener al menos 2 caracteres`,
  'string.max': `${label} no puede exceder 100 caracteres`,
  'string.empty': `${label} es requerido`,
  'any.required': `${label} es requerido`,
});

const registerSchema = Joi.object({
  nombre1: nombre('El primer nombre').required(),
  nombre2: Joi.string().trim().max(100).allow('', null),
  apellido1: nombre('El primer apellido').required(),
  apellido2: Joi.string().trim().max(100).allow('', null),
  // Antes el registro tenía su propia copia de la lista de dominios.
  email: emailPermitido.required(),
  contraseña: password.required(),
  bio: Joi.string().trim().max(500).allow('', null),
});

const loginSchema = Joi.object({
  email: emailBase.required(),
  contraseña: Joi.string().max(128).required().messages({
    'any.required': 'La contraseña es requerida',
    'string.empty': 'La contraseña es requerida',
  }),
});

const otpSchema = Joi.object({
  email: emailBase.required(),
  code: Joi.string().trim().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'El código debe tener 6 dígitos',
    'any.required': 'El código es requerido',
  }),
});

const emailOnlySchema = Joi.object({
  email: emailBase.required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().max(2048).required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().trim().pattern(/^[a-f0-9]{64}$|^[0-9a-f-]{36}$/i).required().messages({
    'string.pattern.base': 'Token inválido o expirado',
  }),
  contraseña: password.required(),
});

// contraseñaActual es opcional: una cuenta creada con Google no tiene
// contraseña y debe poder fijar una. La ruta exige la actual cuando existe.
const changePasswordSchema = Joi.object({
  contraseñaActual: Joi.string().max(128).allow(''),
  nuevaContraseña: password.required(),
});

const deleteAccountSchema = Joi.object({
  contraseña: Joi.string().max(128).allow(''),
  confirmacion: Joi.string().valid('ELIMINAR').required().messages({
    'any.only': 'Escribe ELIMINAR para confirmar',
    'any.required': 'Escribe ELIMINAR para confirmar',
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  otpSchema,
  emailOnlySchema,
  forgotPasswordSchema: emailOnlySchema,
  refreshSchema,
  resetPasswordSchema,
  changePasswordSchema,
  deleteAccountSchema,
};
