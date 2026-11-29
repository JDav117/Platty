const express = require('express');
const router = express.Router();
const RecipesModel = require('../models/recipes.model');

// Vista previa al compartir. WhatsApp, Facebook, X y Telegram no ejecutan
// JavaScript: leen las etiquetas Open Graph del HTML que reciben. La app es
// una SPA con un index.html igual para todas las rutas, así que el enlace que
// se comparte apunta aquí: una página mínima con la foto, el título y la
// descripción de la receta, que lleva a la persona a la receta en la app.

const FRONTEND = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');

// Todo lo que viene de la base pasa por aquí antes de entrar al HTML: una
// receta titulada "<script>…" no debe ejecutarse en nadie.
const escapar = (s = '') => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const recortar = (s = '', max = 180) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

// 1200 × 630 en JPG: el tamaño y formato que todas las redes muestran bien.
const imagenParaRedes = (url) => {
  if (!url) return `${FRONTEND()}/android-chrome-512x512.png`;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', '/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/');
  }
  return url;
};

const pagina = ({ titulo, descripcion, imagen, urlCompartida, destino }) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descripcion}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Platty">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descripcion}">
<meta property="og:image" content="${imagen}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${titulo}">
<meta property="og:url" content="${urlCompartida}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${titulo}">
<meta name="twitter:description" content="${descripcion}">
<meta name="twitter:image" content="${imagen}">
<meta http-equiv="refresh" content="0; url=${destino}">
</head>
<body style="font-family:system-ui,sans-serif;padding:2rem">
<p><a href="${destino}">Abrir ${titulo}</a></p>
</body>
</html>`;

router.get('/:slug', async (req, res) => {
  // Esta página sí es HTML: su propia CSP, que solo deja mostrar imágenes y
  // el estilo en línea del enlace de respaldo.
  res.set('Content-Security-Policy', "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; frame-ancestors 'none'");
  res.type('html');

  const { slug } = req.params;
  const urlCompartida = `${req.protocol}://${req.get('host')}${req.baseUrl}/${encodeURIComponent(slug)}`;
  if (!/^[a-z0-9-]{1,130}$/i.test(slug)) {
    return res.status(404).send(pagina({
      titulo: 'Platty', descripcion: 'Recetas de la comunidad.', imagen: imagenParaRedes(null), urlCompartida, destino: escapar(FRONTEND()),
    }));
  }

  try {
    const receta = await RecipesModel.findBySlug(slug);
    if (!receta) {
      return res.status(404).send(pagina({
        titulo: 'Receta no encontrada · Platty',
        descripcion: 'Esta receta ya no está disponible. Descubre otras en Platty.',
        imagen: imagenParaRedes(null),
        urlCompartida: escapar(urlCompartida),
        destino: escapar(`${FRONTEND()}/explorar`),
      }));
    }
    // Las redes guardan la vista previa en caché; 10 minutos aquí basta para
    // que un cambio de foto o de título se vea pronto.
    res.set('Cache-Control', 'public, max-age=600');
    return res.send(pagina({
      titulo: escapar(`${receta.titulo} · Platty`),
      descripcion: escapar(recortar(receta.descripcion)),
      imagen: escapar(imagenParaRedes(receta.imagenes?.[0]?.url)),
      urlCompartida: escapar(urlCompartida),
      destino: escapar(`${FRONTEND()}/recipes/${encodeURIComponent(receta.slug)}`),
    }));
  } catch (error) {
    console.error('Error en la vista previa de receta:', error.message);
    return res.status(500).send(pagina({
      titulo: 'Platty', descripcion: 'Recetas de la comunidad.', imagen: imagenParaRedes(null), urlCompartida: escapar(urlCompartida), destino: escapar(FRONTEND()),
    }));
  }
});

module.exports = router;
module.exports.escapar = escapar;
module.exports.imagenParaRedes = imagenParaRedes;
