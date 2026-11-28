// Píldora de filtro: elegida = naranja lleno con texto azul noche; libre = pozo crema.
export default function Chip({ active = false, children, count, icon: Icon, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={[
        'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-bold',
        'transition-[background-color,border-color,color,transform] duration-short ease-out active:translate-y-px',
        active
          ? 'border-primary bg-primary text-primary-ink'
          : 'border-transparent bg-paper-2 text-fg hover:border-field/50',
        className,
      ].join(' ')}
      {...props}
    >
      {Icon && <Icon className={`h-5 w-5 transition-transform duration-short ${active ? 'scale-110' : ''}`} aria-hidden="true" />}
      {children}
      {count !== undefined && (
        <span className={`tabular text-xs ${active ? 'text-primary-ink/80' : 'text-muted'}`}>{count}</span>
      )}
    </button>
  );
}
