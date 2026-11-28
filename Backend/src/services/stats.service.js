const { getClient } = require('../config/db');

const headCount = async (tabla, filtro) => {
  let query = getClient().from(tabla).select('*', { count: 'exact', head: true });
  if (filtro) query = filtro(query);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
};

const totales = async () => {
  const [usuarios, recetas, comentarios, categorias, calificaciones, favoritos] = await Promise.all([
    headCount('usuarios'),
    headCount('recetas'),
    headCount('comentarios'),
    headCount('categorias'),
    headCount('ratings'),
    headCount('favoritos'),
  ]);
  return { usuarios, recetas, comentarios, categorias, calificaciones, favoritos };
};

const nuevosEntre = async (inicio, fin) => {
  const rango = (q) => q.gte('created_at', inicio).lte('created_at', fin);
  const [usuarios, recetas, comentarios] = await Promise.all([
    headCount('usuarios', rango),
    headCount('recetas', rango),
    headCount('comentarios', rango),
  ]);
  return { usuarios, recetas, comentarios };
};

// Serie de los últimos 12 meses con los meses vacíos en cero: la función SQL
// solo devuelve los meses con datos y la gráfica quedaba con huecos.
const serieMensual = async (tabla) => {
  const { data, error } = await getClient().rpc('get_monthly_counts', { tabla });
  if (error) throw error;
  const porMes = {};
  (data || []).forEach((r) => { porMes[`${r.anio}-${r.mes}`] = Number(r.total); });

  const hoy = new Date();
  const serie = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    const anio = d.getFullYear();
    const mes = d.getMonth() + 1;
    serie.push({ anio, mes, total: porMes[`${anio}-${mes}`] || 0 });
  }
  return serie;
};

// Antes: una consulta de conteo por CADA usuario registrado (N+1). Ahora una
// función SQL agrega en la base; si la migración aún no se aplicó, se cuenta
// en una sola lectura de la tabla de recetas.
const topCreadores = async (limite = 5) => {
  const supabase = getClient();
  const { data, error } = await supabase.rpc('get_top_creators', { lim: limite });
  if (!error && Array.isArray(data)) {
    return data.map((u) => ({ ...u, total_recetas: Number(u.total_recetas) }));
  }

  const { data: recetas, error: rError } = await supabase.from('recetas').select('usuario_id').limit(10000);
  if (rError) throw rError;
  const conteo = {};
  (recetas || []).forEach((r) => { conteo[r.usuario_id] = (conteo[r.usuario_id] || 0) + 1; });
  const top = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, limite);
  if (!top.length) return [];

  const { data: usuarios, error: uError } = await supabase
    .from('usuarios')
    .select('id, nombre1, apellido1, avatar_url')
    .in('id', top.map(([id]) => Number(id)));
  if (uError) throw uError;
  const porId = Object.fromEntries((usuarios || []).map((u) => [u.id, u]));
  return top
    .map(([id, total]) => (porId[id] ? { ...porId[id], total_recetas: total } : null))
    .filter(Boolean);
};

// Solo recetas con votos: una receta sin calificar no es "la mejor calificada".
const topRecetas = async (limite = 5) => {
  const { data, error } = await getClient()
    .from('recetas_stats')
    .select('id, titulo, slug, avg_rating, total_ratings, total_favoritos')
    .gt('total_ratings', 0)
    .order('avg_rating', { ascending: false })
    .order('total_ratings', { ascending: false })
    .limit(limite);
  if (error) throw error;
  return (data || []).map((r) => ({
    ...r,
    avg_rating: Math.round(Number(r.avg_rating) * 10) / 10,
    total_ratings: Number(r.total_ratings),
    total_favoritos: Number(r.total_favoritos),
  }));
};

module.exports = { totales, nuevosEntre, serieMensual, topCreadores, topRecetas };
