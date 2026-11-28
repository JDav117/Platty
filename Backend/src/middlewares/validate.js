const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property] ?? {}, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      const messages = error.details.map((d) => d.message.replace(/"/g, ''));
      return res.status(400).json({ success: false, message: messages[0] || 'Error de validación', errors: messages });
    }
    req[property] = value;
    next();
  };
};

module.exports = validate;
