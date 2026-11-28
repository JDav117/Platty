import { NavLink } from 'react-router-dom';
import {
  HiOutlineChartBar, HiOutlineClipboardList, HiOutlineDocumentReport, HiOutlineDocumentText, HiOutlineTag, HiOutlineUsers,
} from 'react-icons/hi';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const LINKS = [
  { label: 'Resumen', to: '/admin', icon: HiOutlineChartBar, end: true },
  { label: 'Usuarios', to: '/admin/usuarios', icon: HiOutlineUsers },
  { label: 'Recetas', to: '/admin/recetas', icon: HiOutlineDocumentText },
  { label: 'Categorías', to: '/admin/categorias', icon: HiOutlineTag },
  { label: 'Auditoría', to: '/admin/auditoria', icon: HiOutlineClipboardList },
  { label: 'Reportes', to: '/admin/reportes', icon: HiOutlineDocumentReport },
];

// Barra lateral en escritorio y pestañas desplazables en el teléfono: antes
// la navegación del panel desaparecía por completo bajo 1024px.
export default function AdminLayout({ title, description, actions, children }) {
  useDocumentTitle(`${title} · Administración`);
  return (
    <div className="container-page grid grid-cols-1 gap-8 py-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-10">
      <nav aria-label="Administración" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 hidden font-bold text-muted lg:block">Administración</p>
        <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0 [&::-webkit-scrollbar]:hidden">
          {LINKS.map(({ label, to, icon: Icon, end }) => (
            <li key={to} className="shrink-0">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) => `flex h-11 items-center gap-3 rounded-control px-3 font-bold transition-colors duration-short ${isActive ? 'bg-primary-soft text-primary-text' : 'text-fg hover:bg-paper-2'}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />{label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl">{title}</h1>
            {description && <p className="mt-2 text-muted">{description}</p>}
          </div>
          {actions}
        </header>
        {children}
      </div>
    </div>
  );
}

// Tabla de datos: cabeceras en tipografía de cuerpo, sin mayúsculas forzadas.
export function DataTable({ head, children, caption }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface">
      <table className="w-full min-w-[40rem] text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-b border-line bg-paper-2 text-muted">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
