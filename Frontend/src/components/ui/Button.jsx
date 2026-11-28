import { forwardRef } from 'react';
import Spinner from './Spinner';

// Un solo estilo de botón principal (naranja con texto azul noche); el ámbar
// queda para el CTA que vende (`cta`). Hover = un cambio de color; presionar = 1px.
const VARIANTS = {
  // Naranja del logo con texto azul noche: el par del propio logo (5,5:1).
  primary: 'bg-primary text-primary-ink border-primary hover:bg-primary-hover hover:border-primary-hover',
  cta: 'bg-accent text-accent-ink border-accent hover:bg-accent-300 hover:border-accent-300',
  // Azul noche: la acción sobre el campo naranja de la portada.
  ink: 'bg-ink text-cream border-ink hover:bg-ink-600 hover:border-ink-600 dark:bg-ink-900 dark:border-ink-900',
  secondary: 'bg-transparent text-fg border-fg/80 hover:bg-paper-2',
  ghost: 'bg-transparent text-fg border-transparent hover:bg-paper-2',
  // Contorno azul noche sobre el campo naranja.
  inverse: 'bg-transparent text-ink border-ink/80 hover:bg-ink/10',
  soft: 'bg-primary-soft text-primary-text border-transparent hover:bg-brand-100 dark:hover:bg-brand-900/60',
  danger: 'bg-danger text-danger-ink border-danger hover:brightness-95',
  'danger-ghost': 'bg-transparent text-danger border-transparent hover:bg-danger-soft',
};

const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-base gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10 p-0',
};

const Button = forwardRef(function Button(
  { as: Comp = 'button', children, variant = 'primary', size = 'md', className = '', disabled, loading, type, ...props },
  ref
) {
  const isButton = Comp === 'button';
  return (
    <Comp
      ref={ref}
      type={isButton ? type || 'button' : undefined}
      disabled={isButton ? disabled || loading : undefined}
      aria-busy={loading || undefined}
      aria-disabled={!isButton && disabled ? true : undefined}
      className={[
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-control border-2 font-bold',
        'transition-[background-color,border-color,color,transform] duration-short ease-out active:translate-y-px',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0',
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {loading && <Spinner size="sm" className="-ml-0.5" />}
      {children}
    </Comp>
  );
});

export default Button;
