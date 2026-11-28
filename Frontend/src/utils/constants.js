export const API_URL = import.meta.env.VITE_API_URL || '/api';

export const UNIDADES_MEDIDA = [
  { value: 'g', label: 'Gramos (g)', corto: 'g' },
  { value: 'kg', label: 'Kilogramos (kg)', corto: 'kg' },
  { value: 'mg', label: 'Miligramos (mg)', corto: 'mg' },
  { value: 'ml', label: 'Mililitros (ml)', corto: 'ml' },
  { value: 'l', label: 'Litros (l)', corto: 'l' },
  { value: 'unidades', label: 'Unidades', corto: '' },
  { value: 'tazas', label: 'Tazas', corto: 'tazas' },
  { value: 'cucharadas', label: 'Cucharadas', corto: 'cucharadas' },
  { value: 'cucharaditas', label: 'Cucharaditas', corto: 'cucharaditas' },
  { value: 'pizca', label: 'Pizca', corto: 'pizca' },
  { value: 'al_gusto', label: 'Al gusto', corto: 'al gusto' },
  { value: 'oz', label: 'Onzas (oz)', corto: 'oz' },
  { value: 'lb', label: 'Libras (lb)', corto: 'lb' },
  { value: 'paquete', label: 'Paquete', corto: 'paquete' },
  { value: 'lata', label: 'Lata', corto: 'lata' },
  { value: 'diente', label: 'Diente', corto: 'diente' },
];

export const DIFICULTADES = [
  { value: 'facil', label: 'Fácil', nivel: 1 },
  { value: 'media', label: 'Media', nivel: 2 },
  { value: 'dificil', label: 'Difícil', nivel: 3 },
];

export const ORDENES = [
  { value: 'recientes', label: 'Recientes' },
  { value: 'rating', label: 'Mejor calificadas' },
  { value: 'populares', label: 'Más guardadas' },
  { value: 'rapidas', label: 'Más rápidas' },
];

export const TIEMPOS = [
  { value: '', label: 'Cualquier tiempo' },
  { value: '15', label: 'Hasta 15 min' },
  { value: '30', label: 'Hasta 30 min' },
  { value: '60', label: 'Hasta 1 h' },
];

export const MAX_IMAGENES = 5;
export const MAX_IMAGEN_MB = 10;
