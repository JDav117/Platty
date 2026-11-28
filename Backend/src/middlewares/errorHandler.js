const multer = require('multer');

// Último eslabón: todo error que llegue aquí sale como JSON con un mensaje
// de negocio. El detalle técnico queda en el log del servidor.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // JSON malformado en el cuerpo: es un error del cliente, no un 500.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'El cuerpo de la petición no es JSON válido' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'La petición es demasiado grande' });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Archivo demasiado grande' : `Error de subida: ${err.message}`;
    return res.status(400).json({ success: false, message });
  }
  if (err.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ success: false, message: err.message });
  }

  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  console.error(`[${req.method} ${req.originalUrl}]`, err.message);
  if (statusCode >= 500 && process.env.NODE_ENV !== 'production') console.error(err.stack);

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Error interno del servidor' : err.message,
  });
};

const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Ruta no encontrada' });
};

module.exports = errorHandler;
module.exports.notFound = notFound;
