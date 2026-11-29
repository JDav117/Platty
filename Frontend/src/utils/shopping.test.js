import { describe, expect, it } from 'vitest';
import { agruparLista, cantidadDe, recetasEnLista, textoDeLista } from './shopping';

const ARROZ_CON_LECHE = { id: 14, titulo: 'Arroz con Leche', slug: 'arroz-con-leche' };
const PAELLA = { id: 5, titulo: 'Paella', slug: 'paella' };
const fila = (id, extra) => ({ id, comprado: false, cantidad: null, unidad: null, receta_id: null, receta: null, porciones: null, ...extra });

const FILAS = [
  fila(1, { nombre: 'Arroz', cantidad: 1.5, unidad: 'tazas', receta_id: 14, receta: ARROZ_CON_LECHE, porciones: 6 }),
  fila(2, { nombre: ' arróz ', cantidad: 2, unidad: 'tazas', receta_id: 5, receta: PAELLA, porciones: 4 }),
  fila(3, { nombre: 'Arroz', cantidad: 200, unidad: 'g', receta_id: 5, receta: PAELLA, porciones: 4 }),
  fila(4, { nombre: 'Canela en rama', cantidad: 3, unidad: 'unidades', receta_id: 14, receta: ARROZ_CON_LECHE, porciones: 6, comprado: true }),
  fila(5, { nombre: 'Sal', unidad: 'al_gusto', receta_id: 5, receta: PAELLA, porciones: 4 }),
  fila(6, { nombre: 'Pan' }),
];

describe('agruparLista', () => {
  const { pendientes, comprados } = agruparLista(FILAS);
  const arrozTazas = pendientes.find((g) => g.unidad === 'tazas');

  it('suma el mismo ingrediente con la misma unidad, sin importar tildes ni espacios', () => {
    expect(arrozTazas.cantidad).toBe(3.5);
    expect(arrozTazas.ids).toEqual([1, 2]);
    expect(arrozTazas.recetas.map((r) => r.titulo)).toEqual(['Arroz con Leche', 'Paella']);
  });
  it('no suma unidades distintas', () => {
    expect(pendientes.find((g) => g.unidad === 'g').cantidad).toBe(200);
  });
  it('separa lo comprado y marca lo agregado a mano', () => {
    expect(comprados.map((g) => g.nombre)).toEqual(['Canela en rama']);
    expect(pendientes.find((g) => g.nombre === 'Pan').manual).toBe(true);
  });
  it('una línea sumada solo está comprada si todas sus filas lo están', () => {
    const { pendientes: p } = agruparLista([{ ...FILAS[0], comprado: true }, FILAS[1]]);
    expect(p).toHaveLength(1);
  });
});

describe('textos de la lista', () => {
  const { pendientes } = agruparLista(FILAS);
  it('cantidadDe muestra la cantidad legible', () => {
    expect(cantidadDe(pendientes.find((g) => g.unidad === 'tazas'))).toBe('3½ tazas');
    expect(cantidadDe(pendientes.find((g) => g.nombre === 'Pan'))).toBe('');
  });
  it('el texto para compartir pone "al gusto" después del nombre', () => {
    const texto = textoDeLista(pendientes);
    expect(texto).toContain('- 3½ tazas Arroz');
    expect(texto).toContain('- Sal, al gusto');
    expect(texto).not.toContain('Canela');
  });
  it('recetasEnLista recuerda las porciones de cada receta', () => {
    expect(recetasEnLista(FILAS)).toEqual([{ ...ARROZ_CON_LECHE, porciones: 6 }, { ...PAELLA, porciones: 4 }]);
  });
});
