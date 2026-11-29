import { describe, expect, it } from 'vitest';
import { escalarCantidad, escalarIngredientes, formatCantidad, formatIngrediente } from './formatters';

describe('formatCantidad', () => {
  it('muestra fracciones de cocina', () => {
    expect(formatCantidad(0.5)).toBe('½');
    expect(formatCantidad(1.25)).toBe('1¼');
    expect(formatCantidad(0.75)).toBe('¾');
    expect(formatCantidad(1 / 3)).toBe('⅓');
    expect(formatCantidad(2)).toBe('2');
  });
});

describe('formatIngrediente', () => {
  it('usa singular o plural según la cantidad', () => {
    expect(formatIngrediente(1, 'tazas')).toBe('1 taza');
    expect(formatIngrediente(2, 'tazas')).toBe('2 tazas');
    expect(formatIngrediente(1.5, 'latas')).toContain('1½');
  });
  it('"al gusto" no lleva número', () => {
    expect(formatIngrediente(1, 'al_gusto')).toBe('Al gusto');
  });
});

describe('escalarCantidad (ajustar porciones)', () => {
  it('no cambia nada con las porciones originales', () => {
    expect(escalarCantidad(2, 'tazas', 1)).toBe(2);
  });
  it('redondea tazas y cucharadas a cuartos o tercios', () => {
    expect(escalarCantidad(1, 'tazas', 6 / 4)).toBe(1.5);
    expect(escalarCantidad(1, 'tazas', 1 / 4)).toBe(0.25);
    expect(escalarCantidad(1, 'cucharaditas', 3 / 4)).toBe(0.75);
    expect(escalarCantidad(1, 'tazas', 1 / 3)).toBe(0.33);
  });
  it('lo que se cuenta va de medio en medio y nunca queda en cero', () => {
    expect(escalarCantidad(1, 'lata', 6 / 4)).toBe(1.5);
    expect(escalarCantidad(3, 'unidades', 1 / 4)).toBe(1);
    expect(escalarCantidad(1, 'diente', 1 / 8)).toBe(0.5);
  });
  it('gramos y mililitros se redondean a números redondos', () => {
    expect(escalarCantidad(500, 'g', 6 / 4)).toBe(750);
    expect(escalarCantidad(333, 'ml', 1)).toBe(333);
    expect(escalarCantidad(130, 'g', 6 / 4)).toBe(195);
  });
  it('"al gusto" no se escala', () => {
    expect(escalarCantidad(1, 'al_gusto', 3)).toBe(1);
  });
  it('escalarIngredientes conserva el resto de cada ingrediente', () => {
    const [arroz] = escalarIngredientes([{ id: 1, nombre: 'Arroz', cantidad: '2', unidad: 'tazas' }], 0.5);
    expect(arroz).toEqual({ id: 1, nombre: 'Arroz', cantidad: 1, unidad: 'tazas' });
  });
});
