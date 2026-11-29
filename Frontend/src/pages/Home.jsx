import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HiOutlineEmojiSad, HiOutlineSearch, HiOutlineUserGroup, HiPlus } from 'react-icons/hi';
import { recipesAPI, categoriesAPI } from '../api';
import { errorMessage } from '../api/axios';
import { RecipeGrid } from '../components/recipes/RecipeCard';
import SearchBar from '../components/ui/SearchBar';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import Chip from '../components/ui/Chip';
import Button from '../components/ui/Button';
import { Select } from '../components/ui/Field';
import { RecipeGridSkeleton } from '../components/ui/Skeleton';
import { DIFICULTADES, ORDENES, TIEMPOS } from '../utils/constants';
import { formatNumber } from '../utils/formatters';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useAuthStore } from '../store/authStore';
import { categoryStyle } from '../utils/categories';
import Plate, { Steam } from '../components/ui/Plate';
import { recipeImage } from '../utils/media';
import { TbChefHat } from 'react-icons/tb';

const LIMIT = 12;

export default function Home() {
  useDocumentTitle('Explorar recetas');
  // Los filtros viven en la URL: se pueden compartir, sobreviven a recargar
  // y el botón "atrás" vuelve al filtro anterior.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const cat = params.get('categoria') || '';
  const orden = params.get('orden') || 'recientes';
  const dificultad = params.get('dificultad') || '';
  const tiempo = params.get('tiempo') || '';
  // Todas las recetas o solo las de quienes sigues (con sesión).
  const siguiendo = params.get('siguiendo') === '1';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const user = useAuthStore((s) => s.user);
  const [categorias, setCategorias] = useState([]);
  const [state, setState] = useState({ status: 'loading', recipes: [], total: 0, error: null });
  const [retry, setRetry] = useState(0);

  const update = (cambios, { keepPage = false } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!keepPage) next.delete('page');
    if (next.get('orden') === 'recientes') next.delete('orden');
    setParams(next, { replace: !('page' in cambios) });
  };

  useEffect(() => {
    categoriesAPI.getAll().then(({ data }) => setCategorias(data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    // Una búsqueda nueva cancela la anterior: la respuesta lenta de "arr" ya
    // no pisa los resultados de "arroz".
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: 'loading', error: null }));
    const p = { page, limit: LIMIT };
    if (q) p.search = q;
    if (cat) p.categoria_id = cat;
    if (orden !== 'recientes') p.ordenar = orden;
    if (dificultad) p.dificultad = dificultad;
    if (tiempo) p.tiempo_max = tiempo;
    if (siguiendo && user) p.siguiendo = true;

    recipesAPI.getAll(p, { signal: ctrl.signal })
      .then(({ data }) => setState({ status: 'ready', recipes: data.data || [], total: data.total || 0, error: null, sigueA: data.sigue_a }))
      .catch((err) => {
        if (err.name === 'CanceledError') return;
        setState({ status: 'error', recipes: [], total: 0, error: errorMessage(err, 'No pudimos cargar las recetas.') });
      });
    return () => ctrl.abort();
  }, [q, cat, orden, dificultad, tiempo, siguiendo, page, retry, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const categoriasOrdenadas = useMemo(
    () => [...categorias].sort((a, b) => (b.total_recetas || 0) - (a.total_recetas || 0) || a.nombre.localeCompare(b.nombre)),
    [categorias]
  );
  const hayFiltros = Boolean(q || cat || dificultad || tiempo || orden !== 'recientes');
  const categoriaActual = categorias.find((c) => String(c.id) === cat);

  return (
    <div className="container-page py-8 md:py-12">
      <header className="warm-wash relative overflow-hidden rounded-tile px-5 py-7 sm:px-8 sm:py-9">
        {/* Los platos de esta página, servidos en la cabecera. */}
        <div className="pointer-events-none absolute -bottom-10 right-10 hidden items-end xl:flex" aria-hidden="true">
          {state.recipes.filter((r) => recipeImage(r)).slice(0, 3).map((r, i) => (
            <div key={r.id} className={`relative ${i ? '-ml-6' : ''}`} style={{ zIndex: 3 - i }}>
              {i === 0 && <Steam className="absolute -top-12 left-1/2 h-12 w-20 -translate-x-1/2 text-brand-300" />}
              <Plate
                src={recipeImage(r, 300)}
                rim="border-[0.4rem]"
                className={`mesa-plato aspect-square shadow-lift ${i ? 'w-24 lg:w-28' : 'w-32 lg:w-40'}`}
                style={{ animationDelay: `${i * 90}ms` }}
              />
            </div>
          ))}
        </div>
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            {!categoriaActual && user?.nombre1 && <p className="font-bold text-primary-text">Hola, {user.nombre1}</p>}
            <h1 className="mt-1 text-3xl md:text-5xl">{categoriaActual ? categoriaActual.nombre : '¿Qué cocinamos hoy?'}</h1>
            <p className="mt-2 font-bold text-muted" aria-live="polite">
              {state.status === 'ready' && hayFiltros && (state.total === 1 ? '1 receta' : `${formatNumber(state.total)} recetas`)}
              {state.status === 'ready' && q && <> para “{q}”</>}
              {state.status === 'loading' && 'Buscando…'}
            </p>
          </div>
          {user && <Button as={Link} to="/crear-receta" size="sm" className="md:hidden">
            <HiPlus className="h-4 w-4" aria-hidden="true" />Publicar
          </Button>}
        </div>
      </header>

      {user && (
        <div role="group" aria-label="Qué recetas ver" className="mt-6 inline-flex rounded-full bg-paper-2 p-1">
          {[[false, 'Todas'], [true, 'Siguiendo']].map(([valor, texto]) => (
            <button
              key={texto}
              type="button"
              aria-pressed={siguiendo === valor}
              onClick={() => update({ siguiendo: valor ? '1' : '' })}
              className={`h-10 rounded-full px-5 font-bold transition-colors duration-short ${siguiendo === valor ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg'}`}
            >
              {texto}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <SearchBar value={q} onSearch={(v) => update({ q: v })} placeholder="Busca por plato, ingrediente o categoría" label="Buscar recetas" busy={state.status === 'loading'} />
        {/* En el teléfono los filtros se deslizan de lado, como las categorías:
            en tres columnas de 110 px el texto quedaba cortado. */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <Select className="min-w-[12.5rem] shrink-0 sm:min-w-0" aria-label="Ordenar por" value={orden} onChange={(e) => update({ orden: e.target.value })}>
            {ORDENES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
          <Select className="min-w-[12.5rem] shrink-0 sm:min-w-0" aria-label="Dificultad" value={dificultad} onChange={(e) => update({ dificultad: e.target.value })}>
            <option value="">Toda dificultad</option>
            {DIFICULTADES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </Select>
          <Select className="min-w-[12.5rem] shrink-0 sm:min-w-0" aria-label="Tiempo de preparación" value={tiempo} onChange={(e) => update({ tiempo: e.target.value })}>
            {TIEMPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </div>
      </div>

      {categoriasOrdenadas.length > 0 && (
        <div className="-mx-4 mt-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <div className="flex gap-2" role="group" aria-label="Filtrar por categoría">
            <Chip active={!cat} icon={TbChefHat} onClick={() => update({ categoria: '' })}>Todas</Chip>
            {categoriasOrdenadas.map((c) => (
              <Chip key={c.id} active={cat === String(c.id)} icon={categoryStyle(c).icon} onClick={() => update({ categoria: cat === String(c.id) ? '' : String(c.id) })}>
                {c.nombre}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8">
        {state.status === 'loading' && <RecipeGridSkeleton count={8} />}

        {state.status === 'error' && (
          <EmptyState
            icon={HiOutlineEmojiSad}
            title="No pudimos cargar las recetas"
            message={state.error}
            action={<Button onClick={() => setRetry((r) => r + 1)}>Intentar de nuevo</Button>}
          />
        )}

        {state.status === 'ready' && state.recipes.length === 0 && siguiendo && user && !hayFiltros && (
          <EmptyState
            icon={HiOutlineUserGroup}
            title={state.sigueA === 0 ? 'Aún no sigues a nadie' : 'Quienes sigues aún no publican'}
            message={state.sigueA === 0
              ? 'Abre el perfil de un cocinero y toca “Seguir”: sus recetas aparecerán aquí.'
              : 'Cuando publiquen una receta, la verás aquí primero.'}
            action={<Button variant="secondary" onClick={() => update({ siguiendo: '' })}>Ver todas las recetas</Button>}
          />
        )}

        {state.status === 'ready' && state.recipes.length === 0 && !(siguiendo && user && !hayFiltros) && (
          hayFiltros ? (
            <EmptyState
              icon={HiOutlineSearch}
              title="Nada con esos filtros"
              message={q ? `No encontramos recetas para “${q}”. Prueba con otro ingrediente o quita algún filtro.` : 'Quita algún filtro para ver más recetas.'}
              action={<Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Quitar filtros</Button>}
            />
          ) : (
            <EmptyState
              title="Todavía no hay recetas"
              message="La comunidad está empezando. La primera receta puede ser la tuya."
              action={<Button as={Link} to="/crear-receta">Publicar una receta</Button>}
            />
          )
        )}

        {state.status === 'ready' && state.recipes.length > 0 && (
          <>
            <RecipeGrid recipes={state.recipes} />
            <Pagination
              page={page}
              total={state.total}
              limit={LIMIT}
              onChange={(p) => { update({ page: String(p) }, { keepPage: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            />
          </>
        )}
      </div>
    </div>
  );
}
