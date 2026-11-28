const Joi = require('joi');

const DOMINIOS_PERMITIDOS = [
  'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com',
  'icloud.com', 'protonmail.com', 'mail.com', 'aol.com', 'ymail.com',
  'zoho.com', 'yandex.com', 'gmx.com', 'fastmail.com',
];

// Todo email entra normalizado (sin espacios, en minúsculas): antes
// "Ana@Gmail.com" y "ana@gmail.com" eran dos cuentas distintas.
const emailBase = Joi.string().trim().lowercase().max(150).email().messages({
  'string.email': 'El email no es válido',
  'string.max': 'El email es demasiado largo',
  'string.empty': 'El email es requerido',
  'any.required': 'El email es requerido',
});

// Compartido entre el registro y la edición de perfil. Cuando la regla vivía
// sólo en registerSchema, bastaba con registrarse desde un dominio permitido
// y luego cambiar el email a cualquier otro desde el perfil.
const emailPermitido = emailBase.custom((value, helpers) => {
  const dominio = value.split('@')[1]?.toLowerCase();
  if (!dominio || !DOMINIOS_PERMITIDOS.includes(dominio)) {
    return helpers.message('Solo se permiten correos de dominios conocidos (Gmail, Hotmail, Outlook, Yahoo, etc.)');
  }
  return value;
});

module.exports = { emailBase, emailPermitido, DOMINIOS_PERMITIDOS };
