import { Link, useViewTransitionState } from 'react-router-dom';
import { HiClock, HiHeart, HiStar } from 'react-icons/hi';
import SafeImage from '../ui/SafeImage';
import Avatar from '../ui/Avatar';
import { DIFICULTADES } from '../../utils/constants';
import { formatMinutes, formatNumber, formatRating } from '../../utils/formatters';
import { recipeImage } from '../../utils/media';
import { categoryStyle } from '../../utils/categories';
import { useAuthStore } from '../../store/authStore';

// La foto manda: sin caja alrededor, el plato ocupa la tarjeta y el texto
// queda debajo sobre el papel. Al abrirla, la foto se transforma en la
// portada del detalle (View Transitions).
export default function RecipeCard({ recipe, index = 0, showAuthor = true, priority = false }) {
  const to = `/recipes/${recipe?.slug || recipe?.id}`;
  const transitioning = useViewTransitionState(to);
  const userId = useAuthStore((s) => s.user?.id);
  if (!recipe) return null;

  const img = recipeImage(recipe, 720);
  const dificultad = DIFICULTADES.find((d) => d.value === recipe.dificultad)?.label;
  const nombre = (recipe.creador_nombre || '').split(' ');
  const cat = categoryStyle(recipe.categoria);
  // El autor solo informa cuando es otra persona: en tus propias recetas
  // repetir tu nombre en cada tarjeta es ruido.
  const esMia = userId != null && String(recipe.usuario_id ?? recipe.creador_id) === String(userId);

  return (
    <article className="reveal group relative" style={{ '--i': index }}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-paper-2 transition-[transform,box-shadow] duration-short ease-out group-hover:-translate-y-1 group-hover:shadow-lift">
        <SafeImage
          src={img}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className="h-full w-full object-cover"
          style={transitioning ? { viewTransitionName: 'recipe-hero' } : undefined}
        />
        {recipe.categoria && (
          <span className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold sm:left-3 sm:top-3 sm:gap-1.5 sm:px-2.5 sm:py-1 ${cat.tint}`}>
            <cat.icon className="h-4 w-4" aria-hidden="true" />{recipe.categoria}
          </span>
        )}
      </div>

      <div className="mt-3 min-w-0">
        <h3 className="text-base leading-tight sm:text-lg">
          {/* El enlace cubre toda la tarjeta, pero su nombre es solo el título. */}
          <Link to={to} viewTransition className="rounded-sm transition-colors duration-short group-hover:text-primary-text after:absolute after:inset-0 after:rounded-card after:content-['']">
            {recipe.titulo}
          </Link>
        </h3>

        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1"><HiClock className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Tiempo:</span>{formatMinutes(recipe.tiempo_preparacion)}</span>
          {dificultad && <span>{dificultad}</span>}
          {recipe.total_ratings > 0 && (
            <span className="inline-flex items-center gap-1 font-bold text-fg">
              <HiStar className="h-4 w-4 text-accent-500" aria-hidden="true" />
              <span className="sr-only">Calificación:</span>{formatRating(recipe.avg_rating)}
              <span className="font-medium text-muted">({formatNumber(recipe.total_ratings)})</span>
            </span>
          )}
          {recipe.total_favoritos > 0 && (
            <span className="inline-flex items-center gap-1">
              <HiHeart className="h-4 w-4" aria-hidden="true" /><span className="sr-only">Guardada por</span>{formatNumber(recipe.total_favoritos)}
            </span>
          )}
        </p>

        {showAuthor && !esMia && recipe.creador_nombre && (
          <p className="mt-3 flex items-center gap-2 text-sm font-bold">
            <Avatar nombre1={nombre[0]} apellido1={nombre[1]} avatar_url={recipe.creador_avatar} size="xs" alt="" />
            <span className="truncate">{recipe.creador_nombre}</span>
          </p>
        )}
      </div>
    </article>
  );
}

export function RecipeGrid({ recipes, showAuthor = true }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] sm:gap-x-5 sm:gap-y-9">
      {recipes.map((r, i) => <RecipeCard key={r.id} recipe={r} index={i} showAuthor={showAuthor} priority={i < 4} />)}
    </div>
  );
}
