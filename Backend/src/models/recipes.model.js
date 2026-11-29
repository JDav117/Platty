const { getClient } = require('../config/db');
const { orLiteral } = require('../utils/helpers');

// La vista entrega AVG como numeric con todos sus decimales (4.333333…) y los
// COUNT como bigint. Se normalizan aquí una vez, en lugar de en cada pantalla.
const normalize = (r) => (r ? {
  ...r,
  avg_rating: Math.round(Number(r.avg_rating || 0) * 10) / 10,
  total_ratings: Number(r.total_ratings || 0),
  total_comentarios: Number(r.total_comentarios || 0),
  total_favoritos: Number(r.total_favoritos || 0),
} : r);

// Una sola consulta de imágenes para toda la página de resultados (antes se
// repetía el mismo bloque en tres funciones distintas).
const attachImages = async (supabase, recetas) => {
  if (!recetas || recetas.length === 0) return [];
  const ids = recetas.map((r) => r.id);
  const { data: imagenes, error } = await supabase
    .from('recetas_imagenes')
    .select('id, receta_id, url, orden')
    .in('receta_id', ids)
    .order('orden', { ascending: true });
  if (error) throw error;
  const porReceta = {};
  (imagenes || []).forEach((img) => {
    (porReceta[img.receta_id] ||= []).push({ id: img.id, url: img.url, orden: img.orden });
  });
  return recetas.map((r) => ({ ...normalize(r), imagenes: porReceta[r.id] || [] }));
};

const ORDENES = {
  recientes: [['created_at', false]],
  rating: [['avg_rating', false], ['total_ratings', false], ['created_at', false]],
  populares: [['total_favoritos', false], ['created_at', false]],
  comentarios: [['total_comentarios', false], ['created_at', false]],
  rapidas: [['tiempo_preparacion', true], ['created_at', false]],
};

const RecipesModel = {
  findAll: async ({ page = 1, limit = 12, categoria_id, search, dificultad, tiempo_max, ordenar, usuario_id, usuario_ids } = {}) => {
    const supabase = getClient();
    const offset = (page - 1) * limit;

    let query = supabase.from('recetas_stats').select('*', { count: 'exact' });

    if (categoria_id) query = query.eq('categoria_id', categoria_id);
    if (usuario_id) query = query.eq('usuario_id', usuario_id);
    if (Array.isArray(usuario_ids)) query = query.in('usuario_id', usuario_ids);
    if (dificultad) query = query.eq('dificultad', dificultad);
    if (tiempo_max) query = query.lte('tiempo_preparacion', tiempo_max);

    if (search) {
      const patron = orLiteral(`%${search}%`);
      query = query.or(`titulo.ilike.${patron},descripcion.ilike.${patron},categoria.ilike.${patron}`);
    }

    for (const [col, asc] of ORDENES[ordenar] || ORDENES.recientes) {
      query = query.order(col, { ascending: asc, nullsFirst: false });
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) throw error;

    return { data: await attachImages(supabase, data), total: count || 0, page, limit };
  },

  findByUserId: async (userId, { page = 1, limit = 12 } = {}) =>
    RecipesModel.findAll({ page, limit, usuario_id: userId }),

  findByIds: async (ids) => {
    if (!ids.length) return [];
    const supabase = getClient();
    const { data, error } = await supabase.from('recetas_stats').select('*').in('id', ids);
    if (error) throw error;
    return attachImages(supabase, data);
  },

  findOne: async (column, value) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas_stats')
      .select('*')
      .eq(column, value)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const [conImagenes] = await attachImages(supabase, [data]);
    return conImagenes;
  },

  findById: async (id) => RecipesModel.findOne('id', id),
  findBySlug: async (slug) => RecipesModel.findOne('slug', slug),

  create: async (recetaData) => {
    const supabase = getClient();
    const { data, error } = await supabase.from('recetas').insert(recetaData).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, data) => {
    const supabase = getClient();
    const { data: result, error } = await supabase
      .from('recetas')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return result;
  },

  delete: async (id) => {
    const supabase = getClient();
    const { error } = await supabase.from('recetas').delete().eq('id', id);
    if (error) throw error;
  },

  getOwnerId: async (recetaId) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas')
      .select('usuario_id, titulo')
      .eq('id', recetaId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  exists: async (recetaId) => Boolean(await RecipesModel.getOwnerId(recetaId)),

  // Imágenes de galería
  getImagenes: async (recetaId) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas_imagenes')
      .select('*')
      .eq('receta_id', recetaId)
      .order('orden', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  getImagenesDeRecetas: async (recetaIds) => {
    if (!recetaIds.length) return [];
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas_imagenes')
      .select('public_id')
      .in('receta_id', recetaIds);
    if (error) throw error;
    return data || [];
  },

  addImagenes: async (filas) => {
    if (!filas.length) return [];
    const supabase = getClient();
    const { data, error } = await supabase.from('recetas_imagenes').insert(filas).select();
    if (error) throw error;
    return data;
  },

  deleteImagenesByIds: async (ids) => {
    if (!ids.length) return;
    const supabase = getClient();
    const { error } = await supabase.from('recetas_imagenes').delete().in('id', ids);
    if (error) throw error;
  },

  setOrdenImagen: async (id, orden) => {
    const supabase = getClient();
    const { error } = await supabase.from('recetas_imagenes').update({ orden }).eq('id', id);
    if (error) throw error;
  },

  // Pasos
  getPasos: async (recetaId) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas_pasos')
      .select('id, orden, descripcion, imagen_url')
      .eq('receta_id', recetaId)
      .order('orden', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  // El orden se recalcula aquí (1..n) en vez de confiar en el que manda el
  // cliente: dos pasos con el mismo "orden" dejaban la receta desordenada.
  setPasos: async (recetaId, pasos) => {
    const supabase = getClient();
    const { error: delError } = await supabase.from('recetas_pasos').delete().eq('receta_id', recetaId);
    if (delError) throw delError;
    if (pasos && pasos.length > 0) {
      const filas = [...pasos]
        .sort((a, b) => a.orden - b.orden)
        .map((p, i) => ({ descripcion: p.descripcion, orden: i + 1, receta_id: recetaId }));
      const { error } = await supabase.from('recetas_pasos').insert(filas);
      if (error) throw error;
    }
  },

  // Ingredientes
  getIngredientes: async (recetaId) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('recetas_ingredientes')
      .select('id, nombre, cantidad, unidad, orden')
      .eq('receta_id', recetaId)
      .order('orden', { ascending: true });
    if (error) throw error;
    return (data || []).map((i) => ({ ...i, cantidad: Number(i.cantidad) }));
  },

  setIngredientes: async (recetaId, ingredientes) => {
    const supabase = getClient();
    const { error: delError } = await supabase.from('recetas_ingredientes').delete().eq('receta_id', recetaId);
    if (delError) throw delError;
    if (ingredientes && ingredientes.length > 0) {
      const { error } = await supabase
        .from('recetas_ingredientes')
        .insert(ingredientes.map((ing, i) => ({
          nombre: ing.nombre, cantidad: ing.cantidad, unidad: ing.unidad, receta_id: recetaId, orden: i + 1,
        })));
      if (error) throw error;
    }
  },

  isOwner: async (recetaId, usuarioId) => {
    const receta = await RecipesModel.getOwnerId(recetaId);
    return Boolean(receta) && receta.usuario_id === usuarioId;
  },

  // Cifras del perfil público, todas calculadas desde datos reales.
  getUserStats: async (userId) => {
    const supabase = getClient();
    const [{ data: recetas, error }, { count: guardadas, error: favError }] = await Promise.all([
      supabase
        .from('recetas_stats')
        .select('avg_rating, total_ratings, total_favoritos')
        .eq('usuario_id', userId),
      supabase
        .from('favoritos')
        .select('*', { count: 'exact', head: true })
        .eq('usuario_id', userId),
    ]);
    if (error) throw error;
    if (favError) throw favError;

    const lista = recetas || [];
    const totalRatings = lista.reduce((s, r) => s + Number(r.total_ratings || 0), 0);
    const sumaPonderada = lista.reduce((s, r) => s + Number(r.avg_rating || 0) * Number(r.total_ratings || 0), 0);

    return {
      recetas: lista.length,
      favoritos_recibidos: lista.reduce((s, r) => s + Number(r.total_favoritos || 0), 0),
      favoritos_guardados: guardadas || 0,
      calificaciones: totalRatings,
      rating_promedio: totalRatings ? Math.round((sumaPonderada / totalRatings) * 10) / 10 : 0,
    };
  },
};

module.exports = RecipesModel;
