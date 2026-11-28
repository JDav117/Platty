import { useState } from 'react';
import { HiHeart, HiOutlineHeart } from 'react-icons/hi';
import { formatNumber } from '../../utils/formatters';

// El momento de carácter de la app: el corazón late una vez al guardar.
// Es la única curva con rebote (ver el sello en index.css).
export default function FavoriteButton({ active, count, onToggle, disabled, variant = 'pill', className = '' }) {
  const [beat, setBeat] = useState(0);

  const click = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!active) setBeat((b) => b + 1);
    onToggle?.();
  };

  if (variant === 'overlay') {
    return (
      <button
        type="button"
        onClick={click}
        disabled={disabled}
        aria-pressed={active}
        aria-label={active ? 'Quitar de favoritos' : 'Guardar en favoritos'}
        className={`grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-fg shadow-card transition-[background-color,color,transform] duration-short ease-out hover:bg-surface active:scale-95 ${className}`}
      >
        <span key={beat} className={beat ? 'animate-pop' : ''}>
          {active
            ? <HiHeart className="h-5 w-5 text-danger" aria-hidden="true" />
            : <HiOutlineHeart className="h-5 w-5" aria-hidden="true" />}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={click}
      disabled={disabled}
      aria-pressed={active}
      className={[
        'inline-flex h-11 items-center gap-2 rounded-control border-2 px-4 font-bold',
        'transition-[background-color,border-color,color,transform] duration-short ease-out active:translate-y-px',
        active ? 'border-danger/30 bg-danger-soft text-danger' : 'border-fg/80 text-fg hover:bg-paper-2',
        className,
      ].join(' ')}
    >
      <span key={beat} className={beat ? 'animate-pop' : ''}>
        {active ? <HiHeart className="h-5 w-5" aria-hidden="true" /> : <HiOutlineHeart className="h-5 w-5" aria-hidden="true" />}
      </span>
      {active ? 'Guardada' : 'Guardar'}
      {count !== undefined && <span className="tabular text-sm opacity-75">{formatNumber(count)}</span>}
    </button>
  );
}
