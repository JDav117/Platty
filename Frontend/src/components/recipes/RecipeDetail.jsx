import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HiCheck, HiClock, HiMinus, HiOutlineFire, HiOutlineHeart, HiPlus, HiOutlinePencil, HiOutlineShoppingCart, HiOutlinePlay, HiOutlineShare, HiOutlineTrash, HiStar,
} from 'react-icons/hi';
import { TbBrandTiktok } from 'react-icons/tb';
import RecipeGallery from '../ui/RecipeGallery';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import FavoriteButton from '../ui/FavoriteButton';
import StarRating, { StarDisplay } from '../ui/StarRating';
import { DIFICULTADES } from '../../utils/constants';
import { formatDateRelative, formatIngrediente, formatMinutes, formatNumber, formatRating } from '../../utils/formatters';
import { shareUrl, tiktokEmbed, youtubeEmbed } from '../../utils/media';
import { categoryStyle } from '../../utils/categories';

function ShareButton({ recipe }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = shareUrl(recipe.slug);
    // En el teléfono abre la hoja de compartir del sistema; en escritorio
    // copia el enlace y la etiqueta del botón confirma (sin toast).
    if (navigator.share) {
      try { await navigator.share({ title: recipe.titulo, text: `${recipe.titulo} en Platty`, url }); } catch { /* cancelado */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* sin permiso de portapapeles */ }
  };
  return (
    <Button variant="ghost" onClick={share} aria-live="polite">
      {copied ? <HiCheck className="h-5 w-5" aria-hidden="true" /> : <HiOutlineShare className="h-5 w-5" aria-hidden="true" />}
      {copied ? 'Enlace copiado' : 'Compartir'}
    </Button>
  );
}

// Para cuántas personas se cocina: las cantidades se recalculan al momento.
function Porciones({ value, base, onChange }) {
  const persona = (n) => (n === 1 ? '1 persona' : `${n} personas`);
  const boton = 'grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line bg-surface text-fg transition-[transform,border-color] duration-micro hover:border-fg active:scale-95 disabled:pointer-events-none disabled:opacity-40';
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control bg-surface/70 p-2 pl-4">
      <span className="font-bold">Porciones</span>
      <div className="flex items-center gap-2" role="group" aria-label="Porciones">
        <button type="button" className={boton} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Una persona menos">
          <HiMinus className="h-5 w-5" aria-hidden="true" />
        </button>
        <output aria-live="polite" className="min-w-[6.5rem] text-center font-display text-xl font-extrabold tabular">
          {persona(value)}
        </output>
        <button type="button" className={boton} onClick={() => onChange(value + 1)} disabled={value >= 50} aria-label="Una persona más">
          <HiPlus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      {value !== base && (
        <button type="button" onClick={() => onChange(base)} className="link w-full whitespace-nowrap text-left text-sm">
          Volver a {persona(base)}
        </button>
      )}
    </div>
  );
}

function Ingredientes({ ingredientes, porciones, porcionesBase, onPorciones, enLista, onAgregarLista, agregandoLista }) {
  const location = useLocation();
  const [hechos, setHechos] = useState(() => new Set());
  const toggle = (id) => setHechos((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <section aria-labelledby="ingredientes" className="well p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="ingredientes" className="text-2xl">Ingredientes</h2>
        <span className="text-sm text-muted tabular">{hechos.size}/{ingredientes.length} listos</span>
      </div>
      {onPorciones && <Porciones value={porciones} base={porcionesBase} onChange={onPorciones} />}
      {/* Progreso de la compra: se llena mientras marcas lo que ya tienes. */}
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className="h-full origin-left rounded-full bg-primary transition-transform duration-long ease-out" style={{ transform: `scaleX(${ingredientes.length ? hechos.size / ingredientes.length : 0})` }} />
      </div>
      <ul className="mt-4 divide-y divide-line">
        {ingredientes.map((ing) => {
          const listo = hechos.has(ing.id);
          return (
            <li key={ing.id}>
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <input type="checkbox" checked={listo} onChange={() => toggle(ing.id)} className="pop-check form-checkbox mt-1 h-5 w-5 shrink-0 rounded-md border-2 border-field text-primary-text focus:ring-0 focus:ring-offset-0" />
                <span className={`transition-opacity duration-short ${listo ? 'opacity-50 line-through' : ''}`}>
                  {/* La clave cambia con la cantidad: al ajustar porciones, el número se asienta. */}
                  <span key={ing.cantidad} className={`inline-block font-display font-extrabold tabular text-primary-text ${porciones !== porcionesBase ? 'pop' : ''}`}>
                    {formatIngrediente(ing.cantidad, ing.unidad)}
                  </span>{' '}
                  {ing.nombre}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {!onAgregarLista && ingredientes.length > 0 && (
        <p className="mt-4 border-t border-line pt-4 text-sm text-muted">
          <Link to="/login" state={{ from: location }} className="link font-bold">Inicia sesión</Link> para llevar estos ingredientes a tu lista de compras.
        </p>
      )}
      {onAgregarLista && ingredientes.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          {enLista === porciones ? (
            <p className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-bold text-success">
                <HiCheck className="h-5 w-5" aria-hidden="true" />En tu lista para {porciones === 1 ? '1 persona' : `${porciones} personas`}
              </span>
              <Link to="/lista" className="link font-bold">Ver lista</Link>
            </p>
          ) : (
            <Button variant="secondary" className="w-full" onClick={onAgregarLista} loading={agregandoLista}>
              <HiOutlineShoppingCart className="h-5 w-5" aria-hidden="true" />
              {enLista ? `Actualizar mi lista a ${porciones === 1 ? '1 persona' : `${porciones} personas`}` : 'Agregar a mi lista de compras'}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function Pasos({ pasos, onCook }) {
  const [hechos, setHechos] = useState(() => new Set());
  const toggle = (id) => setHechos((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <section aria-labelledby="preparacion">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="preparacion" className="text-2xl">Preparación</h2>
        {pasos.length > 0 && (
          <Button variant="soft" size="sm" onClick={onCook}>
            <HiOutlinePlay className="h-4 w-4" aria-hidden="true" />Cocinar paso a paso
          </Button>
        )}
      </div>
      <ol className="mt-5 space-y-3">
        {pasos.map((p) => {
          const listo = hechos.has(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                aria-pressed={listo}
                className="group flex w-full gap-4 rounded-card p-3 text-left transition-colors duration-short hover:bg-paper-2"
              >
                <span key={listo ? 'hecho' : 'pendiente'} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold transition-colors duration-short ${listo ? 'pop bg-success text-paper' : 'bg-primary text-primary-ink'}`}>
                  {listo ? <HiCheck className="h-5 w-5" aria-hidden="true" /> : p.orden}
                  <span className="sr-only">{listo ? `Paso ${p.orden}, hecho` : `Paso ${p.orden}`}</span>
                </span>
                <span className={`pt-1.5 leading-relaxed transition-opacity duration-short ${listo ? 'opacity-55' : ''}`}>{p.descripcion}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {pasos.length > 0 && <p className="mt-3 text-sm text-muted">Toca un paso para marcarlo como hecho.</p>}
    </section>
  );
}

function Distribucion({ resumen }) {
  if (!resumen?.total_ratings) return null;
  const max = Math.max(...resumen.distribucion, 1);
  return (
    <ul className="mt-4 space-y-1.5" aria-label="Distribución de calificaciones">
      {[5, 4, 3, 2, 1].map((n) => {
        const c = resumen.distribucion[n - 1];
        return (
          <li key={n} className="flex items-center gap-3 text-sm">
            <span className="w-3 font-bold tabular">{n}</span>
            <HiStar className="h-4 w-4 text-accent-500" aria-hidden="true" />
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-3">
              <span className="block h-full origin-left rounded-full bg-accent-500 transition-transform duration-long ease-out" style={{ transform: `scaleX(${c / max})` }} />
            </span>
            <span className="w-8 text-right text-muted tabular">{formatNumber(c)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function RecipeDetail({
  recipe, resumen, onRate, rating, rateBusy, onFavorite, isFavorito, favCount, isOwner, canInteract, onEdit, onDelete, onCook,
  porciones, porcionesBase, onPorciones, enLista, onAgregarLista, agregandoLista,
}) {
  const location = useLocation();
  if (!recipe) return null;
  const dificultad = DIFICULTADES.find((d) => d.value === recipe.dificultad);
  const autor = (recipe.creador_nombre || '').split(' ');
  // El reproductor se arma desde el id del video, nunca con la URL tal cual.
  const esTiktok = recipe.video_tipo === 'tiktok';
  const embed = esTiktok ? tiktokEmbed(recipe.video_url) : recipe.video_tipo === 'youtube' ? youtubeEmbed(recipe.video_url) : null;
  const avg = resumen?.avg_rating ?? recipe.avg_rating;
  const totalRatings = resumen?.total_ratings ?? recipe.total_ratings;

  return (
    <article>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        <RecipeGallery images={recipe.imagenes} title={recipe.titulo} />

        <div className="flex flex-col">
          {recipe.categoria && (() => {
            const cat = categoryStyle(recipe.categoria);
            return (
              <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${cat.tint}`}>
                <cat.icon className="h-4 w-4" aria-hidden="true" />{recipe.categoria}
              </span>
            );
          })()}
          <h1 className="mt-3 text-4xl md:text-5xl">{recipe.titulo}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">{recipe.descripcion}</p>

          {/* Las cifras de la receta en Gabarito, cada una en su mosaico de color. */}
          <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="tint-orange rounded-card p-3 sm:p-4">
              <dt className="flex items-center gap-1 text-sm font-bold opacity-85"><HiClock className="h-4 w-4" aria-hidden="true" />Tiempo</dt>
              <dd className="mt-1 font-display text-xl font-extrabold tabular sm:text-2xl">{formatMinutes(recipe.tiempo_preparacion)}</dd>
            </div>
            <div className="tint-amber rounded-card p-3 sm:p-4">
              <dt className="flex items-center gap-1 text-sm font-bold opacity-85"><HiOutlineFire className="h-4 w-4" aria-hidden="true" />Dificultad</dt>
              <dd className="mt-1 font-display text-xl font-extrabold sm:text-2xl">{dificultad?.label || '—'}</dd>
            </div>
            <div className="tint-teal rounded-card p-3 sm:p-4">
              <dt className="flex items-center gap-1 text-sm font-bold opacity-85"><HiStar className="h-4 w-4" aria-hidden="true" />Calificación</dt>
              <dd className="mt-1 font-display text-xl font-extrabold tabular sm:text-2xl">
                {totalRatings > 0 ? formatRating(avg) : <span className="text-lg">Sin votos</span>}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            {canInteract && <FavoriteButton active={isFavorito} count={favCount} onToggle={onFavorite} />}
            {!canInteract && (
              <Button as={Link} to="/login" state={{ from: location }} variant="secondary">
                <HiOutlineHeart className="h-5 w-5" aria-hidden="true" />Guardar
              </Button>
            )}
            <ShareButton recipe={recipe} />
            {isOwner && (
              <>
                <Button variant="ghost" onClick={onEdit}><HiOutlinePencil className="h-5 w-5" aria-hidden="true" />Editar</Button>
                <Button variant="danger-ghost" onClick={onDelete}><HiOutlineTrash className="h-5 w-5" aria-hidden="true" />Eliminar</Button>
              </>
            )}
          </div>

          <Link to={`/perfil/${recipe.usuario_id}`} className="group mt-auto flex items-center gap-3 rounded-card pt-8">
            <Avatar nombre1={autor[0]} apellido1={autor[1]} avatar_url={recipe.creador_avatar} size="md" alt="" />
            <span className="min-w-0">
              <span className="block font-bold group-hover:text-primary-text">{recipe.creador_nombre}</span>
              <span className="block text-sm text-muted">Publicada {formatDateRelative(recipe.created_at)}</span>
            </span>
          </Link>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
        <div className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <Ingredientes
            ingredientes={recipe.ingredientes || []}
            porciones={porciones}
            porcionesBase={porcionesBase}
            onPorciones={onPorciones}
            enLista={enLista}
            onAgregarLista={onAgregarLista}
            agregandoLista={agregandoLista}
          />

          <section aria-labelledby="calificar" className="rounded-card border border-line p-5 sm:p-6">
            <h2 id="calificar" className="text-xl">{isOwner ? 'Calificaciones' : '¿La preparaste?'}</h2>
            {totalRatings > 0 && (
              <p className="mt-2 flex items-center gap-2">
                <StarDisplay value={avg} size="md" />
                <span className="font-bold tabular">{formatRating(avg)}</span>
                <span className="text-muted">({totalRatings === 1 ? '1 voto' : `${formatNumber(totalRatings)} votos`})</span>
              </p>
            )}
            {!isOwner && canInteract && (
              <div className="mt-3">
                <StarRating value={rating} onChange={onRate} disabled={rateBusy} label="Califica esta receta" />
                <p className="mt-1 text-sm text-muted" aria-live="polite">
                  {rating ? `Le diste ${rating} ${rating === 1 ? 'estrella' : 'estrellas'}. Puedes cambiarla cuando quieras.` : 'Elige de una a cinco estrellas.'}
                </p>
              </div>
            )}
            {!canInteract && (
              <p className="mt-3 text-muted">
                <Link to="/login" state={{ from: location }} className="link font-bold">Inicia sesión</Link> para calificarla.
              </p>
            )}
            {isOwner && totalRatings === 0 && <p className="mt-2 text-muted">Aún nadie la califica. Compártela para recibir los primeros votos.</p>}
            <Distribucion resumen={resumen} />
          </section>
        </div>

        <div className="space-y-12">
          <Pasos pasos={recipe.pasos || []} onCook={onCook} />

          {embed && (
            <section aria-labelledby="video">
              <h2 id="video" className="text-2xl">Video</h2>
              {/* TikTok se graba en vertical: se muestra así, centrado y con
                  un ancho que cabe en el celular. YouTube va en 16:9. */}
              <div className={`mt-4 overflow-hidden rounded-card bg-ink-900 ${esTiktok ? 'mx-auto aspect-[9/16] w-full max-w-[22rem]' : 'aspect-video'}`}>
                <iframe
                  src={embed}
                  title={`Video de ${recipe.titulo} en ${esTiktok ? 'TikTok' : 'YouTube'}`}
                  className="h-full w-full"
                  loading="lazy"
                  allow="accelerometer; autoplay; encrypted-media; fullscreen; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                  allowFullScreen
                />
              </div>
              {/* Edge, con su prevención de seguimiento, a veces bloquea el
                  reproductor de TikTok dentro de otras páginas y ningún sitio
                  puede evitarlo: siempre queda el camino de abrirlo allá. */}
              {esTiktok && (
                <div className="mx-auto mt-3 flex max-w-[22rem] flex-col items-center gap-2 text-center">
                  <Button as="a" href={recipe.video_url} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm">
                    <TbBrandTiktok className="h-5 w-5" aria-hidden="true" />Ver en TikTok
                  </Button>
                  <p className="text-sm text-muted">¿No carga el video? Algunos navegadores, como Edge, lo bloquean dentro de otras páginas: ábrelo en TikTok.</p>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
