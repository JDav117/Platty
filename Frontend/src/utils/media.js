// El backend guarda los videos de YouTube en forma canónica (watch?v=ID);
// aquí se arma el embed sin confiar en reemplazos de texto sobre la URL.
export const youtubeId = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') return u.searchParams.get('v');
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/);
      return m ? m[1] : null;
    }
  } catch {
    return null;
  }
  return null;
};

export const youtubeEmbed = (url) => {
  const id = youtubeId(url);
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
};

// Pide a Cloudinary una versión del tamaño que se va a mostrar (y en el
// formato que el navegador prefiera). Las URLs de otros orígenes no se tocan.
export const sizedImage = (url, width) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/c_limit,w_${width},q_auto,f_auto/`);
};

export const recipeImage = (recipe, width = 800) => sizedImage(recipe?.imagenes?.[0]?.url, width);

// Enlace para compartir una receta: lo sirve el backend en /r/<slug> con las
// etiquetas Open Graph (foto, título y descripción) que WhatsApp y las redes
// leen para la vista previa, y desde ahí lleva a la receta en la app.
// Con VITE_API_URL absoluta (backend en otro dominio) se usa ese dominio; si
// no, el mismo origen (en desarrollo, el proxy de Vite).
export const shareUrl = (slug) => {
  const api = import.meta.env.VITE_API_URL;
  const base = api && /^https?:\/\//.test(api) ? new URL(api).origin : window.location.origin;
  return `${base}/r/${encodeURIComponent(slug)}`;
};
