// El spinner es la única animación infinita permitida (un cargador). Se
// mantiene con "reducir movimiento" porque comunica estado, pero más lento.
export default function Spinner({ size = 'md', className = '', label }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-7 w-7', lg: 'h-10 w-10' };
  return (
    <span className={`inline-flex items-center justify-center ${className}`} role={label ? 'status' : undefined}>
      <svg className={`${sizes[size]} animate-spin motion-reduce:[animation-duration:2.4s!important] motion-reduce:[animation-iteration-count:infinite!important]`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
        <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

export function PageSpinner({ label = 'Cargando' }) {
  return (
    <div className="grid min-h-[50vh] place-items-center text-primary-text">
      <Spinner size="lg" label={label} />
    </div>
  );
}
