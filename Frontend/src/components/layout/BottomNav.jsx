import { NavLink } from 'react-router-dom';
import {
  HiHeart, HiHome, HiOutlineHeart, HiOutlineHome, HiOutlinePlusCircle, HiOutlineSearch,
  HiOutlineShoppingCart, HiOutlineUser, HiPlusCircle, HiSearch, HiShoppingCart, HiUser,
} from 'react-icons/hi';
import { useAuthStore } from '../../store/authStore';

// Barra inferior del teléfono. El ítem activo lleva el ícono relleno y una
// píldora detrás que entra escalando (transform, nunca width).
export default function BottomNav() {
  const user = useAuthStore((s) => s.user);

  const links = user
    ? [
      { to: '/explorar', icon: HiOutlineSearch, active: HiSearch, label: 'Explorar' },
      { to: '/crear-receta', icon: HiOutlinePlusCircle, active: HiPlusCircle, label: 'Publicar' },
      { to: '/lista', icon: HiOutlineShoppingCart, active: HiShoppingCart, label: 'Lista' },
      { to: '/favoritos', icon: HiOutlineHeart, active: HiHeart, label: 'Favoritos' },
      { to: '/perfil', icon: HiOutlineUser, active: HiUser, label: 'Perfil' },
    ]
    : [
      { to: '/', icon: HiOutlineHome, active: HiHome, label: 'Inicio', end: true },
      { to: '/explorar', icon: HiOutlineSearch, active: HiSearch, label: 'Explorar' },
      { to: '/login', icon: HiOutlineUser, active: HiUser, label: 'Entrar' },
    ];

  return (
    <nav aria-label="Navegación inferior" className="fixed inset-x-0 bottom-0 z-nav border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around">
        {links.map(({ to, icon: Icon, active: ActiveIcon, label, end }) => (
          <li key={to} className="flex flex-1">
            <NavLink to={to} end={end} viewTransition className="group flex flex-1 flex-col items-center justify-center gap-0.5">
              {({ isActive }) => (
                <>
                  <span className="relative grid h-8 w-14 place-items-center">
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 rounded-full bg-primary-soft transition-[transform,opacity] duration-short ease-out ${isActive ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
                    />
                    {isActive
                      ? <ActiveIcon className="relative h-6 w-6 text-primary-text" aria-hidden="true" />
                      : <Icon className="relative h-6 w-6 text-muted group-hover:text-fg" aria-hidden="true" />}
                  </span>
                  <span className={`text-xs font-bold ${isActive ? 'text-primary-text' : 'text-muted'}`}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
