import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

export const formatDateRelative = (date) =>
  date ? formatDistanceToNow(new Date(date), { addSuffix: true, locale: es }) : '';

const fechaLarga = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' });
const fechaMes = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });
const fechaHora = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
const numero = new Intl.NumberFormat('es');
const decimal = new Intl.NumberFormat('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatDate = (date) => (date ? fechaLarga.format(new Date(date)) : '');
export const formatMonthYear = (date) => (date ? fechaMes.format(new Date(date)) : '');
export const formatDateTime = (date) => (date ? fechaHora.format(new Date(date)) : '');
export const formatNumber = (n) => numero.format(Number(n) || 0);
export const formatRating = (n) => decimal.format(Number(n) || 0);

// "45 min", "1 h 30 min": las recetas largas se leían como "90 min".
export const formatMinutes = (min) => {
  const m = Number(min) || 0;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};

// Cantidades legibles: 0.5 → "½", 1.25 → "1¼", 2.00 → "2".
const FRACCIONES = { 0.25: '¼', 0.5: '½', 0.75: '¾', 0.33: '⅓', 0.67: '⅔' };
export const formatCantidad = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '';
  const entero = Math.floor(v);
  const resto = Math.round((v - entero) * 100) / 100;
  if (resto === 0) return String(entero);
  if (FRACCIONES[resto]) return `${entero || ''}${FRACCIONES[resto]}`;
  return numero.format(v);
};

export const getInitials = (n1, a1) => `${(n1 || '?')[0]}${(a1 || '')[0] || ''}`.toUpperCase();

export const fullName = (u) => [u?.nombre1, u?.apellido1].filter(Boolean).join(' ') || 'Usuario';

// Los avatares sin foto toman un tono de la propia marca (petróleo, mango o
// azul noche), nunca un color ajeno a la identidad.
const TONOS = [
  { bg: 'bg-brand-100', fg: 'text-brand-800' },
  { bg: 'bg-accent-200', fg: 'text-ink' },
  { bg: 'bg-brand-600', fg: 'text-cream' },
  { bg: 'bg-cream-300', fg: 'text-ink' },
  { bg: 'bg-ink-600', fg: 'text-cream' },
  { bg: 'bg-accent-400', fg: 'text-ink' },
];
export const avatarTone = (name) => {
  let hash = 0;
  const s = name || '';
  for (let i = 0; i < s.length; i++) hash = s.charCodeAt(i) + ((hash << 5) - hash);
  return TONOS[Math.abs(hash) % TONOS.length];
};

// Unidad en singular o plural según la cantidad: "1 taza", "2 tazas".
const UNIDADES = {
  g: ['g', 'g'], kg: ['kg', 'kg'], mg: ['mg', 'mg'], ml: ['ml', 'ml'], l: ['l', 'l'], oz: ['oz', 'oz'], lb: ['lb', 'lb'],
  unidades: ['', ''], tazas: ['taza', 'tazas'], cucharadas: ['cucharada', 'cucharadas'],
  cucharaditas: ['cucharadita', 'cucharaditas'], pizca: ['pizca', 'pizcas'], paquete: ['paquete', 'paquetes'],
  lata: ['lata', 'latas'], diente: ['diente', 'dientes'],
};
// Escalar porciones: multiplicar y redondear a una medida que alguien pueda
// usar en la cocina. Nadie mide "0,37 tazas" ni "2,6 huevos".
const CONTABLES = ['unidades', 'diente', 'lata', 'paquete', 'pizca'];
const MEDIDAS_CASERAS = ['tazas', 'cucharadas', 'cucharaditas'];
const redondearA = (v, paso) => Math.max(paso, Math.round(v / paso) * paso);
export const escalarCantidad = (cantidad, unidad, factor) => {
  const c = Number(cantidad);
  if (unidad === 'al_gusto' || !Number.isFinite(c) || factor === 1) return c;
  const v = c * factor;
  if (CONTABLES.includes(unidad)) return redondearA(v, 0.5);
  if (MEDIDAS_CASERAS.includes(unidad)) {
    // Cuartos o tercios, lo que quede más cerca (¼, ⅓, ½, ⅔, ¾).
    const cuartos = redondearA(v, 0.25);
    const tercios = Math.max(1 / 3, Math.round(v * 3) / 3);
    return Math.round((Math.abs(cuartos - v) <= Math.abs(tercios - v) ? cuartos : tercios) * 100) / 100;
  }
  if (['g', 'ml', 'mg'].includes(unidad)) return v >= 100 ? redondearA(v, 5) : redondearA(v, 1);
  return v >= 5 ? redondearA(v, 0.5) : redondearA(v, 0.25); // kg, l, lb, oz y otras
};
export const escalarIngredientes = (ingredientes, factor) => (ingredientes || [])
  .map((ing) => ({ ...ing, cantidad: escalarCantidad(ing.cantidad, ing.unidad, factor) }));

export const formatIngrediente = (cantidad, unidad) => {
  if (unidad === 'al_gusto') return 'Al gusto';
  const formas = UNIDADES[unidad] || [unidad, unidad];
  return `${formatCantidad(cantidad)}\u00a0${Number(cantidad) <= 1 ? formas[0] : formas[1]}`.trim();
};
