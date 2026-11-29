import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  HiOutlineCog, HiOutlineHeart, HiOutlineLogout, HiOutlineMoon, HiOutlineSun, HiOutlineUser, HiPlus, HiOutlineChartBar,
} from 'react-icons/hi';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import Logo from '../ui/Logo';
import { fullName } from '../../utils/formatters';
import NotificationBell from './NotificationBell';

function ThemeToggle({ className = '' }) {
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  useUIStore((s) => s.theme);
  const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`grid h-10 w-10 place-items-center rounded-control text-fg transition-colors duration-short hover:bg-paper-2 ${className}`}
      aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'}
    >
      {dark ? <HiOutlineSun className="h-5 w-5" aria-hidden="true" /> : <HiOutlineMoon className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}

const navLink = ({ isActive }) => [
  'relative inline-flex h-10 items-center rounded-control px-3 font-bold transition-colors duration-short',
  isActive ? 'bg-primary-soft text-primary-text' : 'text-fg hover:bg-paper-2',
].join(' ');

// Menú de cuenta con la Popover API: cierre con Esc y clic fuera sin código
// propio. En el teléfono también se abre desde el avatar.
function UserMenu({ user, onLogout }) {
  const ref = useRef(null);
  const close = () => ref.current?.hidePopover?.();
  const item = 'flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left font-bold text-fg transition-colors duration-short hover:bg-paper-2';

  return (
    <>
      <button
        type="button"
        popoverTarget="user-menu"
        className="flex h-11 items-center gap-2 rounded-full pl-1 pr-1 transition-colors duration-short hover:bg-paper-2 md:pr-3"
        aria-label={`Menú de ${fullName(user)}`}
      >
        <Avatar {...user} size="md" alt="" />
        <span className="hidden max-w-[9rem] truncate font-bold md:inline">{user.nombre1}</span>
      </button>
      <div
        ref={ref}
        id="user-menu"
        popover="auto"
        className="user-menu m-0 w-64 rounded-card border border-line bg-surface p-2 text-fg shadow-lift"
      >
        <div className="mb-1 border-b border-line px-3 pb-3 pt-2">
          <p className="truncate font-bold">{fullName(user)}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <Link to="/perfil" onClick={close} className={item}><HiOutlineUser className="h-5 w-5" aria-hidden="true" />Mi perfil</Link>
        <Link to="/favoritos" onClick={close} className={item}><HiOutlineHeart className="h-5 w-5" aria-hidden="true" />Favoritos</Link>
        <Link to="/perfil?tab=configuracion" onClick={close} className={item}><HiOutlineCog className="h-5 w-5" aria-hidden="true" />Configuración</Link>
        {user.rol === 'admin' && (
          <Link to="/admin" onClick={close} className={item}><HiOutlineChartBar className="h-5 w-5" aria-hidden="true" />Panel de administración</Link>
        )}
        <div className="my-1 border-t border-line" />
        <button type="button" onClick={() => { close(); onLogout(); }} className={`${item} text-danger hover:bg-danger-soft`}>
          <HiOutlineLogout className="h-5 w-5" aria-hidden="true" />Cerrar sesión
        </button>
      </div>
    </>
  );
}

export default function Navbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  // La línea inferior aparece solo al desplazarse: arriba de todo la barra se
  // funde con la página.
  useEffect(() => {
    const sentinel = document.getElementById('nav-sentinel');
    if (!sentinel) return undefined;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <span id="nav-sentinel" aria-hidden="true" className="absolute top-0 h-px w-px" />
      <header className={`sticky top-0 z-nav border-b bg-paper transition-colors duration-short ${scrolled ? 'border-line' : 'border-transparent'}`}>
        <nav aria-label="Principal" className="container-page flex h-16 items-center justify-between gap-4">
          <Logo to={user ? '/explorar' : '/'} />

          <div className="flex items-center gap-1 md:gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-1 md:flex">
                  <NavLink to="/explorar" className={navLink} viewTransition>Explorar</NavLink>
                  <NavLink to="/favoritos" className={navLink} viewTransition>Favoritos</NavLink>
                  <NavLink to="/lista" className={navLink} viewTransition>Mi lista</NavLink>
                </div>
                <Button size="sm" className="hidden md:inline-flex" onClick={() => navigate('/crear-receta')}>
                  <HiPlus className="h-4 w-4" aria-hidden="true" />Publicar receta
                </Button>
                <NotificationBell />
                <ThemeToggle />
                <UserMenu user={user} onLogout={() => { logout(); navigate('/'); }} />
              </>
            ) : (
              <>
                <NavLink to="/explorar" className={(a) => `${navLink(a)} hidden sm:inline-flex`} viewTransition>Explorar</NavLink>
                <ThemeToggle />
                <Button as={Link} to="/login" variant="ghost" size="sm">Iniciar sesión</Button>
                <Button as={Link} to="/register" variant="cta" size="sm" className="hidden sm:inline-flex">Crear cuenta</Button>
              </>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
