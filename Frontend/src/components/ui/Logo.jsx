import { Link } from 'react-router-dom';

// El símbolo es el arte del logo "naranja apetito" recortado (burbuja, olla y
// vapor) con fondo transparente; el nombre va en azul noche, como en el logo.
export function BrandMark({ className = 'h-10 w-10' }) {
  return <img src="/platty-mark.png" alt="" aria-hidden="true" width="40" height="40" decoding="async" className={`shrink-0 object-contain ${className}`} />;
}

export default function Logo({ to = '/', className = '', size = 'md', onClick, tone = 'default' }) {
  const s = size === 'lg' ? { mark: 'h-14 w-14', text: 'text-3xl' } : { mark: 'h-10 w-10', text: 'text-[1.65rem]' };
  return (
    <Link to={to} onClick={onClick} className={`group inline-flex items-center gap-2 rounded-control ${className}`} aria-label="Platty, inicio">
      <BrandMark className={`${s.mark} transition-transform duration-long ease-out group-hover:-rotate-12 group-hover:scale-105`} />
      <span className={`font-display font-extrabold leading-none tracking-[-0.03em] ${tone === 'ink' ? 'text-ink' : 'text-fg'} ${s.text}`}>Platty</span>
    </Link>
  );
}
