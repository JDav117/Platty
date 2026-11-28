// "Pollo al limón" daba "pollo-al-limn": [^\w] borraba la letra acentuada
// entera. NFD separa la tilde de la letra y la tilde sí se descarta.
const generateSlug = (text) => {
  const slug = String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ñ/gi, 'n')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 100)
    .replace(/-+$/g, '');
  // Un título hecho solo de símbolos ("¡¡!!") dejaba el slug vacío.
  return slug || 'receta';
};

const makeUniqueSlug = async (supabase, titulo, excludeId = null) => {
  const base = generateSlug(titulo);
  let candidate = base;

  for (let counter = 1; counter < 500; counter++) {
    let query = supabase.from('recetas').select('id').eq('slug', candidate).limit(1);
    if (excludeId) query = query.neq('id', excludeId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) return candidate;
    candidate = `${base}-${counter}`;
  }

  // Quinientas colisiones del mismo título no es un caso real; un sufijo
  // aleatorio evita el bucle infinito que tenía la versión anterior.
  return `${base}-${Date.now().toString(36)}`;
};

module.exports = { generateSlug, makeUniqueSlug };
