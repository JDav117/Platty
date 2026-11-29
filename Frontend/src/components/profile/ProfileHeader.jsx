import { useRef, useState } from 'react';
import { HiOutlineCamera } from 'react-icons/hi';
import Avatar from '../ui/Avatar';
import { BrandMark } from '../ui/Logo';
import Spinner from '../ui/Spinner';
import CountUp from '../ui/CountUp';
import { formatMonthYear, formatNumber, formatRating, fullName } from '../../utils/formatters';

// Cifras reales del perfil, en Gabarito y separadas por una línea fina.
function Stats({ stats }) {
  if (!stats) return null;
  const items = [
    { label: stats.recetas === 1 ? 'receta' : 'recetas', value: <CountUp value={stats.recetas} /> },
    { label: 'veces guardadas', value: <CountUp value={stats.favoritos_recibidos} /> },
    { label: stats.calificaciones ? `promedio (${formatNumber(stats.calificaciones)} votos)` : 'sin votos aún', value: stats.calificaciones ? <CountUp value={stats.rating_promedio} format={formatRating} /> : '—' },
    ...(stats.seguidores !== undefined ? [{ label: stats.seguidores === 1 ? 'seguidor' : 'seguidores', value: <CountUp value={stats.seguidores} /> }] : []),
  ];
  return (
    <dl className={`mt-6 grid gap-y-4 sm:max-w-2xl sm:divide-x sm:divide-ink/15 ${items.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 divide-x divide-ink/15'}`}>
      {items.map((it, i) => (
        <div key={it.label} className={i === 0 ? 'pr-4' : items.length > 3 ? 'sm:px-4' : 'px-4'}>
          <dd className="font-display text-3xl font-extrabold tabular">{it.value}</dd>
          <dt className="mt-0.5 text-sm text-muted">{it.label}</dt>
        </div>
      ))}
    </dl>
  );
}

export default function ProfileHeader({ user, stats, editable = false, onAvatar }) {
  const input = useRef(null);
  const [subiendo, setSubiendo] = useState(false);

  const cambiar = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !onAvatar) return;
    setSubiendo(true);
    try { await onAvatar(f); } finally { setSubiendo(false); }
  };

  return (
    <header className="warm-wash relative flex flex-col gap-6 overflow-hidden rounded-tile p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-8">
      <BrandMark className="pointer-events-none absolute -bottom-10 -right-8 h-48 w-48 -rotate-12 opacity-15" />
      <div className="relative w-fit">
        <Avatar {...user} size="2xl" alt={`Foto de ${fullName(user)}`} className="ring-4 ring-surface" />
        {editable && (
          <>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={subiendo}
              className="absolute bottom-1 right-1 grid h-11 w-11 place-items-center rounded-full border-4 border-paper bg-primary text-primary-ink transition-transform duration-micro active:scale-95"
              aria-label="Cambiar foto de perfil"
            >
              {subiendo ? <Spinner size="sm" /> : <HiOutlineCamera className="h-5 w-5" aria-hidden="true" />}
            </button>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={cambiar} />
          </>
        )}
      </div>
      <div className="relative min-w-0">
        <h1 className="text-4xl md:text-5xl">{fullName(user)}</h1>
        {user?.bio ? <p className="mt-2 max-w-prose text-lg text-muted">{user.bio}</p> : editable && <p className="mt-2 text-muted">Agrega una biografía en Información.</p>}
        {user?.created_at && <p className="mt-2 text-sm text-muted">En Platty desde {formatMonthYear(user.created_at)}</p>}
        <Stats stats={stats} />
      </div>
    </header>
  );
}
