const Joi = require('joi');
const { UNIDADES_MEDIDA } = require('./recipe.schema');

const nombre = Joi.string().trim().min(1).max(200).required().messages({
  'string.empty': 'Escribe qué necesitas comprar',
  'any.required': 'Escribe qué necesitas comprar',
  'string.max': 'El nombre es demasiado largo (máximo 200 caracteres)',
});
const cantidad = Joi.number().positive().max(100000).precision(2).allow(null);
const unidad = Joi.string().valid(...UNIDADES_MEDIDA).allow(null);

// Los ingredientes de una receta, ya ajustados a las porciones elegidas.
const recetaEnListaSchema = Joi.object({
  porciones: Joi.number().integer().min(1).max(50).required(),
  items: Joi.array().items(Joi.object({ nombre, cantidad, unidad })).min(1).max(60).required().messages({
    'array.min': 'La receta no tiene ingredientes para agregar',
    'array.max': 'Demasiados ingredientes en una sola receta',
  }),
});

// Algo escrito a mano ("bolsas", "pan").
const itemManualSchema = Joi.object({
  nombre,
  cantidad: cantidad.default(null),
  unidad: unidad.default(null),
});

// Marcar o desmarcar varias filas a la vez: una línea sumada puede venir
// de varias recetas.
const compradoSchema = Joi.object({
  ids: Joi.array().items(Joi.number().integer().positive()).min(1).max(300).unique().required(),
  comprado: Joi.boolean().required(),
});

module.exports = { recetaEnListaSchema, itemManualSchema, compradoSchema };
