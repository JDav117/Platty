import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import RecipeCard from './RecipeCard';
import { useAuthStore } from '../../store/authStore';
import { renderConRouter } from '../../test/render';

const receta = {
  id: 14, slug: 'arroz-con-leche', titulo: 'Arroz con Leche', categoria: 'Postres',
  tiempo_preparacion: 45, dificultad: 'facil', usuario_id: 1, creador_nombre: 'Jhoan Ortega',
  avg_rating: 4.5, total_ratings: 2, total_favoritos: 3, imagenes: [],
};

describe('RecipeCard', () => {
  it('muestra título, categoría, tiempo, dificultad y calificación, y enlaza a la receta', () => {
    renderConRouter(<RecipeCard recipe={receta} />);
    const enlace = screen.getByRole('link', { name: 'Arroz con Leche' });
    expect(enlace).toHaveAttribute('href', '/recipes/arroz-con-leche');
    expect(screen.getByText('Postres')).toBeInTheDocument();
    expect(screen.getByText('45 min')).toBeInTheDocument();
    expect(screen.getByText('Fácil')).toBeInTheDocument();
    expect(screen.getByText('4,5')).toBeInTheDocument();
  });

  it('muestra el autor a un visitante', () => {
    renderConRouter(<RecipeCard recipe={receta} />);
    expect(screen.getByText('Jhoan Ortega')).toBeInTheDocument();
  });

  it('oculta el autor cuando la receta es tuya', () => {
    useAuthStore.setState({ user: { id: 1, nombre1: 'Jhoan' } });
    renderConRouter(<RecipeCard recipe={receta} />);
    expect(screen.queryByText('Jhoan Ortega')).not.toBeInTheDocument();
  });

  it('muestra el autor cuando la receta es de otra persona', () => {
    useAuthStore.setState({ user: { id: 2, nombre1: 'Valentina' } });
    renderConRouter(<RecipeCard recipe={receta} />);
    expect(screen.getByText('Jhoan Ortega')).toBeInTheDocument();
  });
});
