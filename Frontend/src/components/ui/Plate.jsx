import SafeImage from './SafeImage';

// El vapor del logo: tres trazos que suben. Es el único bucle de la app; se
// detiene fuera de pantalla (.is-offscreen) y con "reducir movimiento".
export function Steam({ className = '' }) {
  return (
    <svg viewBox="0 0 120 70" className={`steam pointer-events-none ${className}`} fill="none" aria-hidden="true">
      {[18, 52, 86].map((x, i) => (
        <path key={x} d={`M${x} 64c-10-12 10-18 0-30s10-18 0-30`} stroke="currentColor" strokeWidth="6" strokeLinecap="round" style={{ '--d': i }} />
      ))}
    </svg>
  );
}

// Un plato: la foto recortada en círculo dentro de un borde crema, como se
// sirve en la mesa. Es la forma que repite toda la app. Sin foto, el plato
// queda vacío (crema), que también es un estado con sentido.
export default function Plate({ src, alt = '', className = '', rim = 'border-[0.6rem] sm:border-[0.9rem]', style, ...img }) {
  return (
    <div className={`plate overflow-hidden rounded-full border-cream bg-cream-200 ${rim} ${className}`} style={style}>
      {src && <SafeImage src={src} alt={alt} className="h-full w-full object-cover" decoding="async" fallbackClassName="bg-cream-200 text-ink/30" {...img} />}
    </div>
  );
}
