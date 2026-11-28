import { useEffect, useState } from 'react';
import { HiClock } from 'react-icons/hi';
import { recipesAPI } from '../../api';
import { recipeImage } from '../../utils/media';
import { formatMinutes } from '../../utils/formatters';
import { categoryStyle } from '../../utils/categories';
import Plate, { Steam } from '../ui/Plate';

// Marco de las pantallas de acceso. A la derecha, la mesa servida: el plato
// del día humeando, dos platos de acompañamiento y una tarjeta que cambia
// según la pantalla. En el registro es la portada de tu recetario, que se
// escribe con tu nombre mientras llenas el formulario.
let platosCache = null;

function useMesa() {
  const [platos, setPlatos] = useState(platosCache || []);
  useEffect(() => {
    if (platosCache) return;
    recipesAPI.getAll({ limit: 8, ordenar: 'rating' })
      .then(({ data }) => {
        platosCache = (data.data || []).filter((r) => recipeImage(r)).slice(0, 3);
        setPlatos(platosCache);
      })
      .catch(() => {});
  }, []);
  return platos;
}

// La tarjeta sobre la mesa: el recetario (registro) o el plato del día.
function Tarjeta({ cook, plato }) {
  if (cook !== undefined) {
    const nombre = cook.trim();
    return (
      <div className="tarjeta-mesa w-[17rem] rounded-card bg-surface p-5 text-fg shadow-lift">
        <p className="text-sm font-bold text-muted">Recetario de</p>
        <p className={`mt-1 min-h-[2.5rem] font-display text-3xl font-extrabold leading-tight [overflow-wrap:anywhere] ${nombre ? 'text-fg' : 'text-muted/60'}`}>
          {nombre || 'tu nombre'}
        </p>
        <div className="mt-4 space-y-2 border-t border-dashed border-line pt-3 text-sm">
          <p className="flex justify-between gap-3"><span className="text-muted">Recetas</span><span className="font-bold">La primera, por publicar</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted">Favoritas</span><span className="font-bold">Las que guardes</span></p>
        </div>
      </div>
    );
  }
  if (!plato) return null;
  const cat = categoryStyle(plato.categoria);
  return (
    <div className="tarjeta-mesa w-[17rem] rounded-card bg-surface p-5 text-fg shadow-lift">
      <p className="text-sm font-bold text-muted">Hoy en la mesa</p>
      <p className="mt-1 font-display text-2xl font-extrabold leading-tight">{plato.titulo}</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${cat.tint}`}>
          <cat.icon className="h-4 w-4" aria-hidden="true" />{plato.categoria}
        </span>
        <span className="inline-flex items-center gap-1 text-muted"><HiClock className="h-4 w-4" aria-hidden="true" />{formatMinutes(plato.tiempo_preparacion)}</span>
      </p>
    </div>
  );
}

export default function AuthShell({ title, subtitle, children, footer, cook }) {
  const [principal, segundo, tercero] = useMesa();

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-12">
        {/* Teléfono y tableta: la mesa en una franja, sin quitarle sitio al formulario. */}
        <div className="warm-field relative mb-8 h-32 w-full max-w-md overflow-hidden rounded-tile sm:h-40 md:hidden" aria-hidden="true">
          <p className="absolute left-5 top-1/2 max-w-[9ch] -translate-y-1/2 font-display text-2xl font-extrabold leading-none text-ink sm:left-6 sm:text-3xl">Cocina, postea y saborea.</p>
          {principal && (
            <>
              <Steam className="absolute right-[3.25rem] top-1 h-10 w-16 text-cream sm:right-[4.5rem] sm:h-12 sm:w-20" />
              <Plate src={recipeImage(principal, 400)} rim="border-[0.4rem]" className="mesa-plato absolute -bottom-10 -right-6 aspect-square w-36 shadow-lift sm:w-44" />
            </>
          )}
          {segundo && <Plate src={recipeImage(segundo, 200)} rim="border-4" className="absolute -bottom-4 right-32 aspect-square w-16 shadow-card sm:right-40 sm:w-20" />}
        </div>

        <div className="reveal w-full max-w-md">
          <h1 className="text-4xl">{title}</h1>
          {subtitle && <p className="mt-3 text-lg text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-6 text-muted">{footer}</div>}
        </div>
      </div>

      {/* Escritorio: la mesa completa, vista desde arriba. */}
      <aside className="warm-field relative hidden overflow-hidden md:block" aria-hidden="true">
        <p className="absolute left-8 top-8 max-w-[12ch] font-display text-4xl font-extrabold leading-[0.95] text-ink lg:left-10 lg:top-10 lg:text-5xl xl:left-14 xl:top-14 xl:text-6xl">
          Cocina, postea y saborea.
        </p>
        {segundo && (
          <Plate src={recipeImage(segundo, 500)} rim="border-[0.6rem]" className="absolute -right-16 top-24 aspect-square w-40 shadow-lift lg:top-16 lg:w-56 xl:w-64" />
        )}
        {tercero && (
          <Plate src={recipeImage(tercero, 400)} rim="border-[0.5rem]" className="absolute -bottom-12 left-8 aspect-square w-32 shadow-lift lg:left-10 lg:w-44" />
        )}
        <div className="absolute left-1/2 top-[55%] w-[min(30rem,78%)] -translate-x-1/2 -translate-y-1/2">
          <Steam className="mx-auto -mb-3 h-24 w-40 text-cream drop-shadow-sm" />
          <Plate src={principal && recipeImage(principal, 900)} className="mesa-plato aspect-square w-full shadow-dialog" />
          <div className="absolute -bottom-16 -right-2 rotate-[-4deg] scale-90 lg:-bottom-10 lg:-right-4 lg:scale-100 xl:-right-12">
            <Tarjeta cook={cook} plato={principal} />
          </div>
        </div>
      </aside>
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-control border-2 border-danger/30 bg-danger-soft px-4 py-3 font-bold text-danger">
      {children}
    </p>
  );
}
