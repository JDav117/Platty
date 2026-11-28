import { Suspense, useEffect } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { useAuthStore } from './store/authStore';
import { useUIStore } from './store/uiStore';
import Navbar from './components/layout/Navbar';
import BottomNav from './components/layout/BottomNav';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { PageSpinner } from './components/ui/Spinner';

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const loading = useAuthStore((s) => s.loading);
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const clearExpired = useAuthStore((s) => s.clearExpired);
  const theme = useUIStore((s) => s.theme);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { checkAuth(); }, [checkAuth]);

  // Sigue al sistema mientras la persona no elija un tema a mano.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme ? theme === 'dark' : mq.matches);
    apply();
    if (theme) return undefined;
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  // Una sesión que venció en segundo plano se explica, en vez de dejar a la
  // persona en una pantalla que de pronto no carga.
  useEffect(() => {
    if (!sessionExpired) return;
    clearExpired();
    toast.error('Tu sesión terminó. Inicia sesión de nuevo para continuar.');
    navigate('/login', { state: { from: location } });
  }, [sessionExpired, clearExpired, navigate, location]);

  // Lleva el foco al contenido nuevo al cambiar de pantalla: el lector de
  // pantalla anuncia la página en lugar de quedarse en el enlace pulsado.
  useEffect(() => {
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-toast rounded-control bg-primary px-4 py-2 font-bold text-primary-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Saltar al contenido
      </a>
      <Toaster
        position="top-center"
        duration={4000}
        closeButton
        toastOptions={{
          classNames: {
            toast: '!rounded-card !border !border-line !bg-surface !text-fg !shadow-lift !font-sans',
            description: '!text-muted',
            actionButton: '!bg-primary !text-primary-ink',
          },
        }}
      />
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1 pb-24 outline-none md:pb-0">
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageSpinner />}>
            {loading ? <PageSpinner label="Abriendo tu sesión" /> : <Outlet />}
          </Suspense>
        </ErrorBoundary>
      </main>
      <BottomNav />
      <ScrollRestoration />
    </div>
  );
}
