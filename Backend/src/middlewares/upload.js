const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { isCloudinaryConfigured } = require('../config/env');

const storage = multer.memoryStorage();

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const TIPOS_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime'];

const LIMITE_IMAGEN = 10 * 1024 * 1024;
const LIMITE_VIDEO = 100 * 1024 * 1024;
const MAX_IMAGENES = 5;

// Cada tipo tiene su filtro y su límite, y multer corta durante la subida.
const filtroPor = (permitidos, etiqueta) => (req, file, cb) => {
  if (permitidos.includes(file.mimetype)) return cb(null, true);
  const err = new Error('Formato de archivo no permitido. Solo ' + etiqueta);
  err.statusCode = 400;
  cb(err, false);
};

// El mimetype lo declara el cliente; los primeros bytes no mienten. Un .exe
// renombrado a foto.jpg pasaba el filtro anterior.
const firmaValida = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || webp;
};

const uploaderImagen = multer({
  storage,
  fileFilter: filtroPor(TIPOS_IMAGEN, 'imágenes (JPEG, PNG, WebP)'),
  limits: { fileSize: LIMITE_IMAGEN, files: MAX_IMAGENES, fields: 30, fieldSize: 256 * 1024 },
});

const uploaderVideo = multer({
  storage,
  fileFilter: filtroPor(TIPOS_VIDEO, 'videos (MP4, WebM, MOV)'),
  limits: { fileSize: LIMITE_VIDEO, files: 1 },
});

const uploadToCloudinary = (buffer, options = {}) => new Promise((resolve, reject) => {
  if (!isCloudinaryConfigured()) {
    const err = new Error('Subir fotos no está disponible en este momento. Inténtalo más tarde.');
    err.statusCode = 503;
    err.expose = true;
    reject(err);
    return;
  }
  const uploadStream = cloudinary.uploader.upload_stream(
    { folder: 'yum_yum', resource_type: 'image', ...options },
    (error, result) => (error ? reject(error) : resolve(result))
  );
  uploadStream.end(buffer);
});

// Borrado de mejor esfuerzo: un fallo de Cloudinary no debe tumbar la
// operación principal, pero queda en el log.
const destroyFromCloudinary = async (publicIds = []) => {
  const ids = publicIds.filter(Boolean);
  await Promise.all(ids.map(async (id) => {
    try {
      await cloudinary.uploader.destroy(id);
    } catch (err) {
      console.error('No se pudo borrar de Cloudinary', id, err.message);
    }
  }));
};

const uploadImages = uploaderImagen.array('imagenes', MAX_IMAGENES);
const uploadSingleImage = uploaderImagen.single('imagen');
const uploadVideo = uploaderVideo.single('video');

const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'Archivo demasiado grande. Máximo 10MB por imagen' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ success: false, message: `Demasiados archivos. Máximo ${MAX_IMAGENES} imágenes` });
    }
    return res.status(400).json({ success: false, message: `Error de subida: ${err.message}` });
  }
  if (err) {
    return res.status(err.statusCode || 400).json({ success: false, message: err.message });
  }
  next();
};

// Envuelve un uploader de multer para usarlo como middleware normal.
const withUpload = (uploader) => (req, res, next) => {
  uploader(req, res, (err) => {
    if (err) return handleUploadError(err, req, res, next);
    const files = req.files || (req.file ? [req.file] : []);
    if (files.some((f) => !firmaValida(f.buffer))) {
      return res.status(400).json({ success: false, message: 'Uno de los archivos no es una imagen válida' });
    }
    next();
  });
};

module.exports = {
  uploadToCloudinary,
  destroyFromCloudinary,
  uploadImages,
  uploadSingleImage,
  uploadVideo,
  handleUploadError,
  withUpload,
  firmaValida,
  MAX_IMAGENES,
};
