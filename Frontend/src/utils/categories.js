import {
  TbBowl, TbBowlChopsticks, TbCake, TbCheese, TbChefHat, TbCookie, TbEggFried, TbGlassFull, TbSalad, TbSoup, TbToolsKitchen2,
} from 'react-icons/tb';

// Cada categoría tiene un ícono de línea (como el trazo del logo) y un tinte
// fijo: el color sigue a la categoría en toda la app, nunca a su posición.
const MAPA = {
  desayunos: { icon: TbEggFried, tint: 'tint-amber' },
  almuerzos: { icon: TbBowlChopsticks, tint: 'tint-orange' },
  cenas: { icon: TbToolsKitchen2, tint: 'tint-teal' },
  postres: { icon: TbCake, tint: 'tint-orange' },
  entradas: { icon: TbCheese, tint: 'tint-amber' },
  ensaladas: { icon: TbSalad, tint: 'tint-teal' },
  bebidas: { icon: TbGlassFull, tint: 'tint-teal' },
  snacks: { icon: TbCookie, tint: 'tint-amber' },
  sopas: { icon: TbSoup, tint: 'tint-orange' },
  pastas: { icon: TbBowl, tint: 'tint-amber' },
};

const POR_DEFECTO = { icon: TbChefHat, tint: 'tint-cream' };

const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const categoryStyle = (cat) => {
  if (!cat) return POR_DEFECTO;
  const key = typeof cat === 'string' ? normalizar(cat) : normalizar(cat.slug || cat.nombre);
  return MAPA[key] || POR_DEFECTO;
};
