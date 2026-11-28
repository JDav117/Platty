import { useState } from 'react';
import { HiStar } from 'react-icons/hi';
import { formatRating } from '../../utils/formatters';

const SIZES = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' };

// Solo lectura: estrellas con relleno parcial (4,3 llena tres y un tercio).
export function StarDisplay({ value = 0, size = 'sm', className = '' }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <span className={`inline-flex ${className}`} role="img" aria-label={`${formatRating(v)} de 5 estrellas`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, v - i));
        return (
          <span key={i} className={`relative ${SIZES[size]}`} aria-hidden="true">
            <HiStar className={`absolute inset-0 ${SIZES[size]} text-line`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <HiStar className={`${SIZES[size]} text-accent-500`} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

// Control: cinco botones con nombre propio. Las estrellas se llenan al pasar
// el puntero o el foco, y la elegida queda marcada con aria-pressed.
export default function StarRating({ value = 0, onChange, size = 'md', disabled = false, label = 'Tu calificación' }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div role="group" aria-label={label} className="inline-flex" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          disabled={disabled}
          onClick={() => onChange?.(s)}
          onMouseEnter={() => setHover(s)}
          onFocus={() => setHover(s)}
          onBlur={() => setHover(0)}
          aria-pressed={value === s}
          aria-label={`${s} ${s === 1 ? 'estrella' : 'estrellas'}`}
          className="group grid h-11 w-10 place-items-center rounded-control disabled:cursor-not-allowed"
        >
          <HiStar
            aria-hidden="true"
            className={`${SIZES[size]} transition-[color,transform] duration-short ease-out group-hover:scale-110 group-active:scale-95 ${s <= shown ? 'text-accent-500' : 'text-line'}`}
          />
        </button>
      ))}
    </div>
  );
}
