import { formatCantidad, formatIngrediente } from './formatters';

// "Arroz", " arroz " y "Arróz" son la misma línea de la lista.
const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Las filas guardadas son una por ingrediente de cada receta; la lista las
// muestra sumadas cuando coinciden el nombre y la unidad. "2 tazas de arroz"
// y "200 g de arroz" quedan en líneas separadas: no se pueden sumar.
export const agruparLista = (filas = []) => {
  const grupos = new Map();
  for (const f of filas) {
    const key = `${normalizar(f.nombre)}|${f.unidad || ''}`;
    let g = grupos.get(key);
    if (!g) {
      g = { key, nombre: f.nombre.trim(), unidad: f.unidad, cantidad: 0, sinCantidad: false, ids: [], compradas: 0, recetas: [], manual: false };
      grupos.set(key, g);
    }
    g.ids.push(f.id);
    if (f.comprado) g.compradas += 1;
    if (f.cantidad === null || f.cantidad === undefined) g.sinCantidad = true;
    else g.cantidad += Number(f.cantidad);
    if (f.receta && !g.recetas.some((r) => r.id === f.receta.id)) g.recetas.push(f.receta);
    if (!f.receta_id) g.manual = true;
  }
  const lista = [...grupos.values()].map((g) => ({
    ...g,
    cantidad: g.cantidad ? Math.round(g.cantidad * 100) / 100 : null,
    comprado: g.compradas === g.ids.length,
  }));
  return {
    pendientes: lista.filter((g) => !g.comprado),
    comprados: lista.filter((g) => g.comprado),
  };
};

// Las recetas que hay en la lista, con las porciones con que se agregaron.
export const recetasEnLista = (filas = []) => {
  const porId = new Map();
  for (const f of filas) {
    if (f.receta && !porId.has(f.receta.id)) porId.set(f.receta.id, { ...f.receta, porciones: f.porciones });
  }
  return [...porId.values()];
};

// "1½ tazas", "3" o nada: "al gusto" va después del nombre ("Sal, al gusto").
export const cantidadDe = (g) => {
  if (g.unidad === 'al_gusto') return '';
  if (g.cantidad === null) return '';
  return g.unidad ? formatIngrediente(g.cantidad, g.unidad) : formatCantidad(g.cantidad);
};

// Texto para mandar por WhatsApp o copiar: solo lo que falta comprar.
export const textoDeLista = (pendientes) => [
  'Lista de compras (Platty)',
  ...pendientes.map((g) => `- ${[cantidadDe(g), g.nombre].filter(Boolean).join(' ')}${g.unidad === 'al_gusto' ? ', al gusto' : ''}`),
].join('\n');
