import { useState } from 'react';
import { HiPhotograph } from 'react-icons/hi';

// Una URL de foto que ya no existe mostraba el ícono de imagen rota del
// navegador; ahora cae a un pozo crema con un ícono.
export default function SafeImage({ src, alt = '', className = '', fallbackClassName = '', style, ...props }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className={`grid h-full w-full place-items-center bg-paper-2 text-muted ${fallbackClassName}`} style={style} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <HiPhotograph className="h-10 w-10" aria-hidden="true" />
      </span>
    );
  }
  return <img src={src} alt={alt} className={className} style={style} onError={() => setBroken(true)} {...props} />;
}
