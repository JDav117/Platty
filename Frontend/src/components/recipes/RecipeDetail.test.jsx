import { describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecipeDetail from './RecipeDetail';
import { renderConRouter } from '../../test/render';

const receta = {
  id: 14, slug: 'arroz-con-leche', titulo: 'Arroz con Leche', descripcion: 'Cremoso, con canela y pasas.',
  categoria: 'Postres', tiempo_preparacion: 45, dificultad: 'facil', porciones: 4,
  usuario_id: 1, creador_nombre: 'Jhoan Ortega', created_at: '2026-06-15T00:00:00Z',
  avg_rating: 0, total_ratings: 0, imagenes: [],
  ingredientes: [
    { id: 1, nombre: 'Arroz', cantidad: 1, unidad: 'tazas' },
    { id: 2, nombre: 'Sal', cantidad: 1, unidad: 'al_gusto' },
  ],
  pasos: [{ id: 1, orden: 1, descripcion: 'Cocinar el arroz.' }],
};

const pintar = (props = {}) => {
  const base = {
    recipe: receta, porciones: 4, porcionesBase: 4, onPorciones: vi.fn(),
    isOwner: false, canInteract: true, onRate: vi.fn(), onFavorite: vi.fn(), onCook: vi.fn(),
    onEdit: vi.fn(), onDelete: vi.fn(), favCount: 0, rating: 0,
  };
  return renderConRouter(<RecipeDetail {...base} {...props} />, { ruta: '/recipes/arroz-con-leche' });
};

const ingredientes = () => within(screen.getByRole('region', { name: 'Ingredientes' }));

describe('RecipeDetail: porciones', () => {
  it('muestra para cuántas personas es y deja cambiarlo', async () => {
    const onPorciones = vi.fn();
    pintar({ onPorciones });
    expect(screen.getByText('4 personas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Una persona más' }));
    expect(onPorciones).toHaveBeenCalledWith(5);
    await userEvent.click(screen.getByRole('button', { name: 'Una persona menos' }));
    expect(onPorciones).toHaveBeenCalledWith(3);
  });

  it('no baja de 1 persona y ofrece volver a la receta original', async () => {
    const onPorciones = vi.fn();
    pintar({ porciones: 1, onPorciones });
    expect(screen.getByRole('button', { name: 'Una persona menos' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Volver a 4 personas' }));
    expect(onPorciones).toHaveBeenCalledWith(4);
  });
});

describe('RecipeDetail: lista de compras', () => {
  it('ofrece agregar los ingredientes a la lista', async () => {
    const onAgregarLista = vi.fn();
    pintar({ onAgregarLista });
    await userEvent.click(ingredientes().getByRole('button', { name: /Agregar a mi lista de compras/ }));
    expect(onAgregarLista).toHaveBeenCalledOnce();
  });

  it('si ya está en la lista con esas porciones, lo dice y enlaza a la lista', () => {
    pintar({ onAgregarLista: vi.fn(), enLista: 4 });
    expect(ingredientes().getByText(/En tu lista para 4 personas/)).toBeInTheDocument();
    expect(ingredientes().getByRole('link', { name: 'Ver lista' })).toHaveAttribute('href', '/lista');
  });

  it('si cambiaste las porciones, ofrece actualizar la lista', () => {
    pintar({ onAgregarLista: vi.fn(), enLista: 4, porciones: 6 });
    expect(ingredientes().getByRole('button', { name: /Actualizar mi lista a 6 personas/ })).toBeInTheDocument();
  });
});

describe('RecipeDetail: visitante sin cuenta', () => {
  it('puede leer la receta e invita a iniciar sesión para guardar, calificar y la lista', () => {
    pintar({ canInteract: false });
    expect(screen.getByRole('heading', { level: 1, name: 'Arroz con Leche' })).toBeInTheDocument();
    expect(screen.getByText('Cocinar el arroz.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Guardar/ })).toHaveAttribute('href', '/login');
    expect(screen.getByText(/para calificarla/)).toBeInTheDocument();
    expect(screen.getByText(/para llevar estos ingredientes a tu lista/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agregar a mi lista/ })).not.toBeInTheDocument();
  });

  it('el dueño no puede calificar su propia receta', () => {
    pintar({ isOwner: true });
    expect(screen.getByRole('heading', { name: 'Calificaciones' })).toBeInTheDocument();
    expect(screen.queryByText('Elige de una a cinco estrellas.')).not.toBeInTheDocument();
  });
});
