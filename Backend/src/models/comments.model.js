const { getClient } = require('../config/db');

const mapRow = (c, userMap) => ({
  id: c.id,
  contenido: c.contenido,
  created_at: c.created_at,
  updated_at: c.updated_at,
  parent_id: c.parent_id,
  editado: Boolean(c.updated_at && c.created_at && new Date(c.updated_at) - new Date(c.created_at) > 1000),
  usuario: userMap[c.usuario_id] || { id: c.usuario_id, nombre1: 'Usuario', apellido1: 'eliminado' },
});

const CommentsModel = {
  findByReceta: async (recetaId, { page = 1, limit = 10 }) => {
    const supabase = getClient();
    const offset = (page - 1) * limit;

    const { data, error, count } = await supabase
      .from('comentarios')
      .select('*', { count: 'exact' })
      .eq('receta_id', recetaId)
      .is('parent_id', null)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    const comentarioIds = data.map((c) => c.id);
    let respuestas = [];
    if (comentarioIds.length > 0) {
      const { data: replies, error: repliesError } = await supabase
        .from('comentarios')
        .select('*')
        .in('parent_id', comentarioIds)
        .order('created_at', { ascending: true });
      if (repliesError) throw repliesError;
      respuestas = replies || [];
    }

    const userIds = [...new Set([...data, ...respuestas].map((c) => c.usuario_id))];
    const userMap = {};
    if (userIds.length > 0) {
      const { data: usuarios, error: userError } = await supabase
        .from('usuarios')
        .select('id, nombre1, apellido1, avatar_url')
        .in('id', userIds);
      if (userError) throw userError;
      (usuarios || []).forEach((u) => { userMap[u.id] = u; });
    }

    // El total cuenta también las respuestas: "Comentarios (3)" con nueve
    // mensajes en pantalla no cuadraba.
    const { count: totalConRespuestas } = await supabase
      .from('comentarios')
      .select('*', { count: 'exact', head: true })
      .eq('receta_id', recetaId);

    return {
      data: data.map((c) => ({
        ...mapRow(c, userMap),
        respuestas: respuestas.filter((r) => r.parent_id === c.id).map((r) => mapRow(r, userMap)),
      })),
      total: count || 0,
      total_con_respuestas: totalConRespuestas || 0,
      page,
      limit,
    };
  },

  create: async (data) => {
    const supabase = getClient();
    const { data: result, error } = await supabase.from('comentarios').insert(data).select().single();
    if (error) throw error;
    return result;
  },

  update: async (id, contenido) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('comentarios')
      .update({ contenido, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const supabase = getClient();
    const { error } = await supabase.from('comentarios').delete().eq('id', id);
    if (error) throw error;
  },

  findById: async (id) => {
    const supabase = getClient();
    const { data, error } = await supabase.from('comentarios').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  },
};

module.exports = CommentsModel;
