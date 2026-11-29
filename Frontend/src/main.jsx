import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminRoute from './components/auth/AdminRoute';
import Landing from './pages/Landing';
import './index.css';
import { API_URL } from './utils/constants';

// Despierta el backend en cuanto se abre la app (en el plan gratis de Render
// se duerme sin visitas): mientras la persona mira la portada, el servidor
// ya está arrancando. No espera respuesta ni muestra errores.
fetch(`${API_URL}/health`, { cache: 'no-store' }).catch(() => {});

// Router de datos: habilita las transiciones de vista de React Router
// (la foto de la tarjeta viaja hasta el detalle de la receta).
// Cada pantalla se carga al visitarla; el panel de administración y sus
// gráficas ya no viajan en el paquete inicial de quien solo mira recetas.
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const GoogleCallback = lazy(() => import('./pages/GoogleCallback'));
const RecipeDetailPage = lazy(() => import('./pages/RecipeDetailPage'));
const CreateRecipePage = lazy(() => import('./pages/CreateRecipePage'));
const EditRecipePage = lazy(() => import('./pages/EditRecipePage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const PublicProfilePage = lazy(() => import('./pages/PublicProfilePage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const ShoppingListPage = lazy(() => import('./pages/ShoppingListPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/AdminUsers'));
const AdminRecipes = lazy(() => import('./pages/AdminRecipes'));
const AdminCategories = lazy(() => import('./pages/AdminCategories'));
const AdminAudit = lazy(() => import('./pages/AdminAudit'));
const AdminReports = lazy(() => import('./pages/AdminReports'));
const NotFound = lazy(() => import('./pages/NotFound'));

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;
const admin = (el) => <AdminRoute>{el}</AdminRoute>;

const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/explorar', element: <Home /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/verify-email', element: <VerifyEmail /> },
      { path: '/auth/google/callback', element: <GoogleCallback /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/recipes/:slug', element: <RecipeDetailPage /> },
      { path: '/crear-receta', element: guard(<CreateRecipePage />) },
      { path: '/editar-receta/:id', element: guard(<EditRecipePage />) },
      { path: '/perfil', element: guard(<ProfilePage />) },
      { path: '/perfil/:userId', element: <PublicProfilePage /> },
      { path: '/favoritos', element: guard(<FavoritesPage />) },
      { path: '/lista', element: guard(<ShoppingListPage />) },
      { path: '/admin', element: admin(<AdminDashboard />) },
      { path: '/admin/usuarios', element: admin(<AdminUsers />) },
      { path: '/admin/recetas', element: admin(<AdminRecipes />) },
      { path: '/admin/categorias', element: admin(<AdminCategories />) },
      { path: '/admin/auditoria', element: admin(<AdminAudit />) },
      { path: '/admin/reportes', element: admin(<AdminReports />) },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
