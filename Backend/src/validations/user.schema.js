const Joi = require('joi');
const { emailPermitido } = require('./email');

const updateProfileSchema = Joi.object({
  nombre1: Joi.string().trim().min(2).max(100),
  nombre2: Joi.string().trim().max(100).allow('', null),
  apellido1: Joi.string().trim().min(2).max(100),
  apellido2: Joi.string().trim().max(100).allow('', null),
  bio: Joi.string().trim().max(500).allow('', null),
  // misma restricción de dominios que el registro
  email: emailPermitido,
}).min(1);

const contenido = Joi.string().trim().min(1).max(2000).required().messages({
  'string.empty': 'El comentario no puede estar vacío',
  'string.max': 'El comentario no puede exceder 2000 caracteres',
  'any.required': 'El contenido es requerido',
});

// receta_id debe declararse aquí: validate() corre con stripUnknown,
// así que cualquier campo ausente del schema se borra del body antes
// de llegar al handler.
const commentSchema = Joi.object({
  receta_id: Joi.number().integer().positive().required().messages({
    'any.required': 'receta_id es requerido',
  }),
  contenido,
  parent_id: Joi.number().integer().positive().allow(null),
});

// Antes la edición no validaba nada: un PUT aceptaba 5 MB de texto.
const commentUpdateSchema = Joi.object({ contenido });

const ratingSchema = Joi.object({
  receta_id: Joi.number().integer().positive().required().messages({
    'any.required': 'receta_id es requerido',
  }),
  puntaje: Joi.number().integer().min(1).max(5).required(),
});

const favoriteSchema = Joi.object({
  receta_id: Joi.number().integer().positive().required().messages({
    'any.required': 'receta_id es requerido',
  }),
});

const roleSchema = Joi.object({
  rol: Joi.string().valid('usuario', 'admin').required().messages({
    'any.only': 'Rol inválido. Debe ser usuario o admin',
  }),
});

const statusSchema = Joi.object({
  is_active: Joi.boolean().required(),
});

module.exports = {
  updateProfileSchema,
  commentSchema,
  commentUpdateSchema,
  ratingSchema,
  favoriteSchema,
  roleSchema,
  statusSchema,
};
