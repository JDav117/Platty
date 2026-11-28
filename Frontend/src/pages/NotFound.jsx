import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Plate, { Steam } from '../components/ui/Plate';
import { useAuthStore } from '../store/authStore';
import useDocumentTitle from '../hooks/useDocumentTitle';

// Un plato vacío que todavía humea: lo que buscabas ya no está servido.
export default function NotFound() {
  useDocumentTitle('Página no encontrada');
  const user = useAuthStore((s) => s.user);
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12 sm:py-16">
      <div className="grid w-full max-w-4xl items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
        <div className="relative mx-auto w-full max-w-[15rem] pt-14 sm:max-w-[19rem] md:max-w-none" aria-hidden="true">
          <Steam className="absolute left-1/2 top-0 h-16 w-28 -translate-x-1/2 text-brand-300" />
          <div className="warm-field rounded-full p-5 sm:p-7">
            <Plate rim="border-[0.9rem]" className="mesa-plato grid aspect-square w-full place-items-center shadow-dialog" />
          </div>
          <p className="absolute inset-x-0 top-[58%] -translate-y-1/2 text-center font-display text-[clamp(3rem,10vw,5rem)] font-extrabold leading-none tracking-[-0.04em] text-ink/80 tabular">404</p>
        </div>
        <div className="reveal text-center md:text-left">
          <h1 className="text-4xl sm:text-5xl">Esta página no está en el menú</h1>
          <p className="mt-4 text-lg text-muted">El enlace puede estar mal escrito o la receta ya no existe.</p>
          <div className="mt-8 flex justify-center md:justify-start">
            <Button as={Link} to={user ? '/explorar' : '/'} size="lg">{user ? 'Explorar recetas' : 'Ir al inicio'}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
