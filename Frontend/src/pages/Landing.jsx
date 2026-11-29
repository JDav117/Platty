import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiArrowRight, HiClock, HiStar } from 'react-icons/hi';
import { TbHeart } from 'react-icons/tb';
import { useAuthStore } from '../store/authStore';
import { categoriesAPI, recipesAPI } from '../api';
import Button from '../components/ui/Button';
import { BrandMark } from '../components/ui/Logo';
import Reveal from '../components/ui/Reveal';
import { Skeleton } from '../components/ui/Skeleton';
import SafeImage from '../components/ui/SafeImage';
import Plate, { Steam } from '../components/ui/Plate';
import { DIFICULTADES } from '../utils/constants';
import { formatIngrediente, formatMinutes, formatRating } from '../utils/formatters';
import { categoryStyle } from '../utils/categories';
import { recipeImage } from '../utils/media';
import useDocumentTitle from '../hooks/useDocumentTitle';

// Las cuatro funciones, cada una señalada con su número sobre la receta real.
const FUNCIONES = [
  { titulo: 'Publica tus recetas', texto: 'Con fotos, ingredientes medidos y los pasos en orden.' },
  { titulo: 'Guarda tus favoritas', texto: 'Tu colección personal, a un toque desde cualquier receta.' },
  { titulo: 'Califica y comenta', texto: 'Cuéntale a quien la publicó cómo te quedó.' },
  { titulo: 'Cocina paso a paso', texto: 'Un modo de cocina con letra grande y la pantalla encendida.' },
];

const dificultadDe = (r) => DIFICULTADES.find((d) => d.value === r.dificultad)?.label;

// Firma de la página: el plato del día, recién servido y humeando.
function HeroPlate({ recetas, cargando }) {
  const [principal, segunda] = recetas;
  if (cargando) {
    return <Skeleton className="mx-auto aspect-square w-full max-w-[32rem] rounded-full bg-cream/40" aria-hidden="true" />;
  }
  if (!principal) return null;
  const cat = categoryStyle(principal.categoria);

  return (
    <div className="relative mx-auto w-full max-w-[34rem] pt-16 sm:pt-20">
      {segunda && (
        <Plate
          src={recipeImage(segunda, 500)}
          aria-hidden="true"
          rim="border-[0.45rem] sm:border-[0.6rem]"
          className="absolute -right-4 top-4 aspect-square w-[34%] shadow-lift sm:-right-10"
        />
      )}
      <Steam className="absolute left-1/2 top-0 h-20 w-32 -translate-x-1/2 text-cream drop-shadow-sm sm:h-24 sm:w-40" />
      <Reveal index={2} className="plate-set relative">
        <Plate src={recipeImage(principal, 1000)} alt={principal.titulo} fetchPriority="high" className="aspect-square w-full shadow-dialog" />
        {/* El ticket del plato: qué es y cuánto tarda. */}
        <Link
          to={`/recipes/${principal.slug}`}
          className="group absolute -bottom-4 left-0 max-w-[80%] rounded-card bg-surface p-4 pr-5 text-fg shadow-lift transition-transform duration-short ease-out hover:-translate-y-0.5 sm:-left-6 sm:p-5"
        >
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-bold ${cat.tint}`}>
            <cat.icon className="h-4 w-4" aria-hidden="true" />{principal.categoria}
          </span>
          <span className="mt-2 block font-display text-2xl font-extrabold leading-tight group-hover:text-primary-text">{principal.titulo}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><HiClock className="h-4 w-4" aria-hidden="true" />{formatMinutes(principal.tiempo_preparacion)}</span>
            <span>{dificultadDe(principal)}</span>
            {principal.total_ratings > 0 && (
              <span className="inline-flex items-center gap-1 font-bold text-fg">
                <HiStar className="h-4 w-4 text-accent-500" aria-hidden="true" />{formatRating(principal.avg_rating)}
              </span>
            )}
          </span>
        </Link>
      </Reveal>
    </div>
  );
}

// "Lo último" como la carta de un restaurante: un plato por fila, el nombre
// grande y lo que hace falta para decidir (tipo, tiempo, dificultad).
function Carta({ recetas, destino }) {
  return (
    <ol className="carta border-t-2 border-fg">
      {recetas.map((r, i) => {
        const cat = categoryStyle(r.categoria);
        const lead = i === 0;
        return (
          <li key={r.id} className="scroll-reveal border-b border-line">
            <Link
              to={destino(`/recipes/${r.slug}`)}
              className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-card px-1 transition-colors duration-short sm:gap-6 sm:px-3 md:grid-cols-[auto_minmax(0,1fr)_11rem_7rem_6rem_auto] hover:bg-paper-2 ${lead ? 'py-5 sm:py-6' : 'py-3.5 sm:py-4'}`}
            >
              <Plate
                src={recipeImage(r, lead ? 400 : 200)}
                loading="lazy"
                rim="border-4"
                className={`plate-spin shrink-0 shadow-card ${lead ? 'h-20 w-20 sm:h-32 sm:w-32' : 'h-16 w-16 sm:h-20 sm:w-20'}`}
              />
              <span className="min-w-0">
                <span className={`block font-display font-extrabold leading-tight transition-colors duration-short group-hover:text-primary-text ${lead ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-3xl'}`}>
                  {r.titulo}
                </span>
                {/* En móvil, los datos van bajo el nombre. */}
                <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted md:hidden">
                  <span>{r.categoria}</span><span>{formatMinutes(r.tiempo_preparacion)}</span><span>{dificultadDe(r)}</span>
                </span>
              </span>
              <span className="hidden items-center gap-2 font-bold md:inline-flex">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${cat.tint}`}><cat.icon className="h-5 w-5" aria-hidden="true" /></span>
                <span className="truncate">{r.categoria}</span>
              </span>
              <span className="hidden items-center gap-1.5 tabular md:inline-flex"><HiClock className="h-4 w-4 text-muted" aria-hidden="true" />{formatMinutes(r.tiempo_preparacion)}</span>
              <span className="hidden text-muted md:block">{dificultadDe(r)}</span>
              <HiArrowRight className="nudge h-6 w-6 text-primary-text" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

// Una receta real, anotada: cada número señala dónde vive una función.
function Marca({ n, className = '' }) {
  return (
    <span aria-hidden="true" className={`absolute z-raised grid h-9 w-9 place-items-center rounded-full bg-accent font-display text-lg font-extrabold text-accent-ink ring-4 ring-surface ${className}`}>
      {n}
    </span>
  );
}

function RecetaAnotada({ detalle }) {
  const estrellas = Math.round(detalle.avg_rating || 0);
  return (
    <div className="scroll-reveal relative rounded-tile bg-surface p-4 text-fg shadow-dialog sm:p-6">
      <div className="relative">
        <Marca n={1} className="-left-2 -top-2 sm:-left-4 sm:-top-4" />
        <SafeImage src={recipeImage(detalle, 1000)} alt="" loading="lazy" decoding="async" className="aspect-[16/9] w-full rounded-card object-cover" />
      </div>
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-2xl sm:text-3xl">{detalle.titulo}</h3>
          <p className="relative mt-2 inline-flex items-center gap-1 text-accent-500">
            {[1, 2, 3, 4, 5].map((s) => <HiStar key={s} className={`h-5 w-5 ${s <= estrellas ? '' : 'opacity-30'}`} aria-hidden="true" />)}
            <span className="ml-1 text-sm font-bold text-fg">{detalle.total_ratings > 0 ? formatRating(detalle.avg_rating) : 'Sin calificar'}</span>
            <Marca n={3} className="-right-11 top-1/2 -translate-y-1/2" />
          </p>
        </div>
        <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-line text-primary-text" aria-hidden="true">
          <TbHeart className="h-6 w-6" />
          <Marca n={2} className="-right-3 -top-3" />
        </span>
      </div>
      <div className="mt-6 grid gap-6 border-t border-line pt-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ul className="divide-y divide-line text-sm">
          {detalle.ingredientes.slice(0, 5).map((ing) => (
            <li key={ing.id} className="flex items-baseline gap-3 py-2">
              <span className="min-w-20 shrink-0 font-display text-base font-extrabold tabular text-primary-text">{formatIngrediente(ing.cantidad, ing.unidad)}</span>
              <span>{ing.nombre}</span>
            </li>
          ))}
        </ul>
        <ol className="relative space-y-3">
          <Marca n={4} className="-top-4 right-0" />
          {detalle.pasos.slice(0, 3).map((p) => (
            <li key={p.id} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-display font-extrabold text-primary-ink">{p.orden}</span>
              <p className="line-clamp-3 pt-1 text-sm text-muted">{p.descripcion}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default function Landing() {
  useDocumentTitle('Recetas de la comunidad');
  const user = useAuthStore((s) => s.user);
  const [recientes, setRecientes] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [detalle, setDetalle] = useState(null);
  const [cargando, setCargando] = useState(true);
  const hero = useRef(null);

  // Recetas reales, no métricas inventadas: se actualiza solo y no afirma una
  // escala que la comunidad todavía no tiene.
  useEffect(() => {
    let vivo = true;
    recipesAPI.getAll({ limit: 9 })
      .then(({ data }) => {
        if (!vivo) return;
        const lista = data.data || [];
        setRecientes(lista);
        const conPasos = lista[0];
        if (conPasos) recipesAPI.getBySlug(conPasos.slug).then(({ data: d }) => vivo && setDetalle(d.data)).catch(() => {});
      })
      .catch(() => {})
      .finally(() => vivo && setCargando(false));
    categoriesAPI.getAll().then(({ data }) => vivo && setCategorias((data.data || []).filter((c) => c.total_recetas > 0))).catch(() => {});
    return () => { vivo = false; };
  }, []);

  // El vapor se pausa cuando el hero sale de pantalla: no gasta batería
  // mientras nadie lo ve.
  useEffect(() => {
    const el = hero.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-offscreen', !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Las recetas y Explorar son públicos; solo publicar pide cuenta.
  const destino = (path) => (user || !path.startsWith('/crear-receta') ? path : '/register');
  const conFoto = recientes.filter((r) => recipeImage(r));

  return (
    <div>
      {/* ---------- Hero: el plato del día sobre el aro naranja del logo ---------- */}
      <section ref={hero} className="warm-field relative overflow-hidden">
        <div className="container-page grid items-center gap-12 pb-20 pt-12 md:pb-24 lg:min-h-[min(calc(100dvh-4rem),54rem)] lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-12 lg:py-16">
          <div>
            <Reveal as="h1" className="max-w-[15ch] font-display text-display font-extrabold text-ink">
              Cocina, postea y saborea.
            </Reveal>
            <Reveal as="p" index={1} className="mt-6 max-w-[34ch] text-lg font-bold text-ink/80 sm:text-xl">
              Comparte tus recetas con fotos y pasos, y guarda las de otros.
            </Reveal>
            <Reveal index={2} className="mt-9 flex flex-wrap gap-3">
              {user ? (
                <Button as={Link} to="/explorar" variant="ink" size="lg" viewTransition>
                  Explorar recetas <HiArrowRight className="nudge h-5 w-5" aria-hidden="true" />
                </Button>
              ) : (
                <>
                  <Button as={Link} to="/register" variant="ink" size="lg">
                    Crear cuenta gratis <HiArrowRight className="nudge h-5 w-5" aria-hidden="true" />
                  </Button>
                  <Button as={Link} to="/login" variant="inverse" size="lg">Ya tengo cuenta</Button>
                </>
              )}
            </Reveal>
          </div>
          <HeroPlate recetas={conFoto} cargando={cargando} />
        </div>
      </section>

      {/* ---------- Lo último, como la carta del día ---------- */}
      <section className="container-page py-20 md:py-28" aria-labelledby="ultimas">
        <div className="scroll-reveal mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="ultimas" className="text-4xl md:text-5xl">Lo último de la comunidad</h2>
          <Link to={destino('/explorar')} className="link font-bold">Ver todas las recetas</Link>
        </div>

        {cargando ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-card" />)}
          </div>
        ) : recientes.length === 0 ? (
          <p className="well p-8 text-muted">
            Todavía no hay recetas publicadas. <Link to={destino('/crear-receta')} className="link">Publica la primera</Link>.
          </p>
        ) : (
          <Carta recetas={recientes.slice(0, 6)} destino={destino} />
        )}
      </section>

      {/* ---------- Una receta en Platty: la receta real, anotada ---------- */}
      <section className="bg-teal-800 py-20 text-cream md:py-28 dark:bg-teal-900" aria-labelledby="anatomia">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="scroll-reveal">
            <h2 id="anatomia" className="text-4xl text-cream md:text-5xl">Una receta en Platty</h2>
            {detalle && (
              <p className="mt-4 max-w-[40ch] text-lg text-cream/85">
                Así se ve {detalle.titulo}: medidas claras y pasos numerados.
              </p>
            )}
            <ol className="mt-10 space-y-6">
              {FUNCIONES.map((f, i) => (
                <li key={f.titulo} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
                  <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-accent font-display text-lg font-extrabold text-accent-ink">{i + 1}</span>
                  <div>
                    <p className="font-display text-xl font-extrabold text-cream">{f.titulo}</p>
                    <p className="mt-0.5 text-cream/80">{f.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          {detalle ? <RecetaAnotada detalle={detalle} /> : <Skeleton className="min-h-[30rem] rounded-tile bg-cream/10" />}
        </div>
      </section>

      {/* ---------- Busca por antojo: cada categoría con su ícono y su color ---------- */}
      {categorias.length > 0 && (
        <section className="container-page grid gap-10 py-20 md:py-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16" aria-labelledby="categorias">
          <h2 id="categorias" className="scroll-reveal text-4xl md:text-5xl">Busca por antojo</h2>
          <ul className="flex flex-wrap gap-3 sm:gap-4">
            {categorias.map((c) => {
              const st = categoryStyle(c);
              return (
                <li key={c.id} className="scroll-reveal">
                  <Link
                    to={destino(`/explorar?categoria=${c.id}`)}
                    className="antojo group inline-flex h-14 items-center gap-2.5 rounded-full border-2 border-line bg-surface pl-1.5 pr-5 font-display text-lg font-extrabold transition-[transform,border-color] duration-short ease-out hover:-translate-y-0.5 hover:border-fg sm:h-[4.5rem] sm:gap-3 sm:pl-2 sm:pr-6 sm:text-2xl"
                  >
                    <span className={`wiggle-on-hover grid h-10 w-10 shrink-0 place-items-center rounded-full sm:h-14 sm:w-14 ${st.tint}`}>
                      <st.icon className="h-5 w-5 sm:h-7 sm:w-7" aria-hidden="true" />
                    </span>
                    {c.nombre}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ---------- Cierre: banda azul noche, el color del nombre ---------- */}
      {!user && (
        <section className="relative overflow-hidden bg-ink text-cream dark:border-y dark:border-line dark:bg-ink-800" aria-labelledby="cierre">
          <BrandMark className="pointer-events-none absolute -bottom-16 -right-10 hidden h-80 w-80 -rotate-12 opacity-90 md:block" />
          <div className="container-page relative py-20 md:py-28">
            <div className="scroll-reveal max-w-3xl">
              <h2 id="cierre" className="text-5xl text-cream md:text-6xl">¿Listo para compartir tu sazón?</h2>
              <p className="mt-5 max-w-[46ch] text-lg text-cream/85">Crear la cuenta toma un minuto. La primera receta, lo que tarde en salir del horno.</p>
              <Button as={Link} to="/register" size="lg" className="mt-9">
                Crear cuenta gratis <HiArrowRight className="nudge h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* ---------- Pie: el nombre en grande sobre los enlaces ---------- */}
      <footer className="border-t border-line">
        <div className="container-page pb-8 pt-14">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <p className="max-w-[28ch] text-lg text-muted">Recetas caseras de la comunidad, con fotos y paso a paso.</p>
            <nav aria-label="Pie de página" className="grid grid-cols-2 gap-x-12 gap-y-2 font-bold">
              <Link to={destino('/explorar')} className="hover:text-primary-text">Explorar recetas</Link>
              <Link to={destino('/crear-receta')} className="hover:text-primary-text">Publicar una receta</Link>
              {!user && <Link to="/login" className="hover:text-primary-text">Iniciar sesión</Link>}
              {!user && <Link to="/register" className="hover:text-primary-text">Crear cuenta</Link>}
            </nav>
          </div>
          <div className="mt-12 flex items-end justify-between gap-6 border-t border-line pt-6">
            <p className="flex items-center gap-3 font-display text-[clamp(3.5rem,11vw,9rem)] font-extrabold leading-none tracking-tight" aria-hidden="true">
              <BrandMark className="h-[0.8em] w-[0.8em]" />Platty
            </p>
            <p className="shrink-0 pb-2 text-sm text-muted">© {new Date().getFullYear()} Platty</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
