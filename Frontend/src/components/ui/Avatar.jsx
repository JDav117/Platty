import { useState } from 'react';
import { getInitials, avatarTone } from '../../utils/formatters';
import { sizedImage } from '../../utils/media';

const SIZES = {
  xs: 'h-6 w-6 text-[0.625rem]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
  '2xl': 'h-32 w-32 text-4xl',
};
const PX = { xs: 48, sm: 64, md: 80, lg: 128, xl: 192, '2xl': 256 };

export default function Avatar({ nombre1, apellido1, avatar_url, size = 'md', className = '', alt }) {
  const [broken, setBroken] = useState(false);
  const nombre = [nombre1, apellido1].filter(Boolean).join(' ');

  if (avatar_url && !broken) {
    return (
      <img
        src={sizedImage(avatar_url, PX[size])}
        alt={alt ?? (nombre ? `Foto de ${nombre}` : '')}
        loading={size === '2xl' || size === 'xl' ? 'eager' : 'lazy'}
        fetchPriority={size === '2xl' ? 'high' : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`${SIZES[size]} shrink-0 rounded-full bg-paper-2 object-cover ${className}`}
      />
    );
  }

  const tone = avatarTone(nombre);
  return (
    <span
      role={alt === '' ? undefined : 'img'}
      aria-label={alt === '' ? undefined : (nombre || 'Usuario')}
      aria-hidden={alt === '' ? true : undefined}
      className={`${SIZES[size]} ${tone.bg} ${tone.fg} inline-grid shrink-0 place-items-center rounded-full font-display font-extrabold ${className}`}
    >
      {getInitials(nombre1, apellido1)}
    </span>
  );
}
