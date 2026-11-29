import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShoppingListPage from './ShoppingListPage';
import { shoppingAPI } from '../api';
import { renderConRouter } from '../test/render';

vi.mock('../api', () => ({
  shoppingAPI: {
    getAll: vi.fn(), setComprado: vi.fn(), addItem: vi.fn(), removeItem: vi.fn(), removeReceta: vi.fn(), clear: vi.fn(),
  },
}));

const RECETA = { id: 14, titulo: 'Arroz con Leche', slug: 'arroz-con-leche' };
const OTRA = { id: 5, titulo: 'Paella', slug: 'paella' };
const FILAS = [
  { id: 1, receta_id: 14, receta: RECETA, porciones: 6, nombre: 'Arroz', cantidad: 1.5, unidad: 'tazas', comprado: false },
  { id: 2, receta_id: 5, receta: OTRA, porciones: 4, nombre: 'Arroz', cantidad: 2, unidad: 'tazas', comprado: false },
  { id: 3, receta_id: null, receta: null, porciones: null, nombre: 'Pan', cantidad: null, unidad: null, comprado: false },
];
const respuesta = (data) => Promise.resolve({ data: { success: true, data } });

describe('ShoppingListPage', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('suma los ingredientes repetidos y dice de qué recetas vienen', async () => {
    shoppingAPI.getAll.mockReturnValue(respuesta(FILAS));
    renderConRouter(<ShoppingListPage />);
    expect(await screen.findByText('Faltan 2 cosas por comprar')).toBeInTheDocument();
    expect(screen.getByText('3½ tazas', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('de Arroz con Leche y Paella')).toBeInTheDocument();
    expect(screen.getByText('agregado a mano')).toBeInTheDocument();
    expect(screen.getByText('6 personas')).toBeInTheDocument();
  });

  it('tachar una línea sumada marca a la vez todas sus filas', async () => {
    shoppingAPI.getAll.mockReturnValue(respuesta(FILAS));
    shoppingAPI.setComprado.mockImplementation((ids, comprado) => respuesta(FILAS.map((f) => (ids.includes(f.id) ? { ...f, comprado } : f))));
    renderConRouter(<ShoppingListPage />);
    const [arroz] = await screen.findAllByRole('checkbox');
    await userEvent.click(arroz);
    expect(shoppingAPI.setComprado).toHaveBeenCalledWith([1, 2], true);
    expect(await screen.findByText('Ya en el carrito (1)')).toBeInTheDocument();
  });

  it('agrega algo escrito a mano', async () => {
    shoppingAPI.getAll.mockReturnValue(respuesta(FILAS));
    shoppingAPI.addItem.mockReturnValue(respuesta([...FILAS, { id: 4, receta_id: null, receta: null, nombre: 'Bolsas', cantidad: null, unidad: null, comprado: false }]));
    renderConRouter(<ShoppingListPage />);
    await userEvent.type(await screen.findByLabelText('Agregar algo a la lista'), 'Bolsas');
    await userEvent.click(screen.getByRole('button', { name: /Agregar/ }));
    expect(shoppingAPI.addItem).toHaveBeenCalledWith({ nombre: 'Bolsas' });
    expect(await screen.findByText('Bolsas')).toBeInTheDocument();
  });

  it('con la lista vacía explica cómo llenarla', async () => {
    shoppingAPI.getAll.mockReturnValue(respuesta([]));
    renderConRouter(<ShoppingListPage />);
    expect(await screen.findByText('Tu lista está vacía')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar recetas' })).toHaveAttribute('href', '/explorar');
  });

  it('si la carga falla, lo dice y deja reintentar', async () => {
    shoppingAPI.getAll.mockReturnValueOnce(Promise.reject(new Error('sin red'))).mockReturnValue(respuesta([]));
    renderConRouter(<ShoppingListPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Intentar de nuevo' }));
    expect(await screen.findByText('Tu lista está vacía')).toBeInTheDocument();
  });
});
