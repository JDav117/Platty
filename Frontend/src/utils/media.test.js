import { describe, expect, it, vi } from 'vitest';
import { recipeImage, shareUrl, sizedImage, youtubeId } from './media';
import { categoryStyle } from './categories';

const CLOUDINARY = 'https://res.cloudinary.com/demo/image/upload/v1/yum_yum/a.jpg';

describe('imágenes', () => {
  it('pide a Cloudinary la foto al tamaño justo y en formato moderno', () => {
    expect(sizedImage(CLOUDINARY, 720)).toBe('https://res.cloudinary.com/demo/image/upload/c_limit,w_720,q_auto,f_auto/v1/yum_yum/a.jpg');
  });
  it('deja intactas las imágenes de otros sitios', () => {
    expect(sizedImage('https://example.com/a.jpg', 720)).toBe('https://example.com/a.jpg');
  });
  it('recipeImage toma la primera foto de la receta', () => {
    expect(recipeImage({ imagenes: [{ url: CLOUDINARY }] }, 400)).toContain('w_400');
    expect(recipeImage({ imagenes: [] })).toBeUndefined();
  });
});

describe('shareUrl (vista previa al compartir)', () => {
  it('usa el mismo origen cuando la API es relativa', () => {
    vi.stubEnv('VITE_API_URL', '/api');
    expect(shareUrl('arroz-con-leche')).toBe(`${window.location.origin}/r/arroz-con-leche`);
  });
  it('usa el dominio del backend cuando la API está en otro sitio', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.platty.app/api');
    expect(shareUrl('arroz con leche')).toBe('https://api.platty.app/r/arroz%20con%20leche');
  });
});

describe('youtubeId', () => {
  it('reconoce los enlaces de YouTube', () => {
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://example.com')).toBeFalsy();
  });
});

describe('categoryStyle', () => {
  it('la categoría tiene siempre el mismo ícono y color, con o sin tildes', () => {
    expect(categoryStyle('Postres').tint).toBe(categoryStyle({ slug: 'postres' }).tint);
    expect(categoryStyle('Ensaladas').tint).toBe('tint-teal');
  });
  it('una categoría desconocida usa el estilo por defecto', () => {
    expect(categoryStyle('Comida marciana').tint).toBe('tint-cream');
    expect(categoryStyle(null).tint).toBe('tint-cream');
  });
});

describe('videos de TikTok', () => {
  it('saca el id de los enlaces de TikTok', async () => {
    const { tiktokId } = await import('./media');
    expect(tiktokId('https://www.tiktok.com/@cocina.ana/video/7234567890123456789?is_from_webapp=1')).toBe('7234567890123456789');
    expect(tiktokId('https://m.tiktok.com/v/7234567890123456789.html')).toBe('7234567890123456789');
    expect(tiktokId('https://evil.com/tiktok.com/@a/video/7234567890123456789')).toBeNull();
    expect(tiktokId('https://tiktok.com.evil.com/@a/video/7234567890123456789')).toBeNull();
  });
  it('arma el reproductor oficial de TikTok', async () => {
    const { tiktokEmbed } = await import('./media');
    expect(tiktokEmbed('https://www.tiktok.com/@a/video/7234567890123456789')).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7234567890123456789\?/);
    expect(tiktokEmbed('https://youtu.be/dQw4w9WgXcQ')).toBeNull();
  });
  it('reconoce la plataforma sin que el usuario la elija', async () => {
    const { plataformaVideo } = await import('./media');
    expect(plataformaVideo('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
    expect(plataformaVideo(' https://www.tiktok.com/@a/video/7234567890123456789 ')).toBe('tiktok');
    expect(plataformaVideo('https://vm.tiktok.com/ZMabc123/')).toBe('tiktok');
    expect(plataformaVideo('https://res.cloudinary.com/demo/video/upload/a.mp4')).toBeNull();
    expect(plataformaVideo('')).toBeNull();
  });
});
