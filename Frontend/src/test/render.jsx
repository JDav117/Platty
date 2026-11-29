import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

// Pinta un componente dentro de un router de datos en memoria (la app usa
// createBrowserRouter: View Transitions y useLocation lo necesitan).
// Devuelve también el router, para mirar a qué ruta navegó.
export function renderConRouter(ui, { ruta = '/', rutas = [] } = {}) {
  const router = createMemoryRouter(
    [{ path: '*', element: ui }, ...rutas],
    { initialEntries: [ruta] }
  );
  return { router, ...render(<RouterProvider router={router} />) };
}
