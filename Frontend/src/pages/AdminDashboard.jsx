import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiStar } from 'react-icons/hi';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import AdminLayout from '../components/admin/AdminLayout';
import MonthlyChart from '../components/admin/MonthlyChart';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { formatNumber, formatRating } from '../utils/formatters';

// Las cifras cuentan desde cero al cargar (solo cifras reales, 600 ms, con
// "reducir movimiento" aparecen ya completas).
function Tick({ value }) {
  const [shown, setShown] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return undefined; }
    const start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / 600);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return <>{formatNumber(shown)}</>;
}

function Stat({ label, value, extra, to }) {
  const body = (
    <>
      <dd className="font-display text-4xl font-extrabold tabular"><Tick value={value} /></dd>
      <dt className="mt-1 font-bold">{label}</dt>
      {extra && <p className="mt-0.5 text-sm text-muted">{extra}</p>}
    </>
  );
  return (
    <div className="bg-surface">
      {to
        ? <Link to={to} className="block h-full p-4 transition-colors duration-short hover:bg-paper-2">{body}</Link>
        : <div className="p-4">{body}</div>}
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    adminAPI.getDashboard().then(({ data: d }) => setData(d.data)).catch((err) => setError(errorMessage(err, 'No pudimos cargar el resumen.')));
  };
  useEffect(load, []);

  if (error) {
    return <AdminLayout title="Resumen"><EmptyState title="El resumen no cargó" message={error} action={<Button onClick={load}>Intentar de nuevo</Button>} /></AdminLayout>;
  }

  const r = data?.resumen;
  const mes = data?.esteMes;

  return (
    <AdminLayout title="Resumen" description="Cómo va la comunidad, con datos de hoy.">
      {!data ? (
        <div className="space-y-6" role="status">
          <span className="sr-only">Cargando resumen</span>
          <Skeleton className="h-28 rounded-card" />
          <div className="grid gap-6 xl:grid-cols-2"><Skeleton className="h-80 rounded-card" /><Skeleton className="h-80 rounded-card" /></div>
        </div>
      ) : (
        <div className="space-y-8">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
            <Stat label="Usuarios" value={r.totalUsuarios} extra={`${formatNumber(mes.usuarios)} este mes`} to="/admin/usuarios" />
            <Stat label="Recetas" value={r.totalRecetas} extra={`${formatNumber(mes.recetas)} este mes`} to="/admin/recetas" />
            <Stat label="Comentarios" value={r.totalComentarios} extra={`${formatNumber(mes.comentarios)} este mes`} />
            <Stat label="Calificaciones" value={r.totalCalificaciones} />
            <Stat label="Guardadas" value={r.totalFavoritos} />
            <Stat label="Categorías" value={r.totalCategorias} to="/admin/categorias" />
          </dl>

          <div className="grid gap-6 xl:grid-cols-2">
            <MonthlyChart title="Usuarios nuevos por mes" data={data.graficas.usuariosPorMes} unidad={['usuario', 'usuarios']} />
            <MonthlyChart title="Recetas nuevas por mes" data={data.graficas.recetasPorMes} unidad={['receta', 'recetas']} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-card border border-line bg-surface p-5" aria-labelledby="top-recetas">
              <h2 id="top-recetas" className="text-lg">Mejor calificadas</h2>
              {data.topRecetas.length === 0 ? (
                <p className="mt-3 text-muted">Ninguna receta tiene votos todavía.</p>
              ) : (
                <ol className="mt-3 divide-y divide-line">
                  {data.topRecetas.map((t, i) => (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <span className="w-6 font-display text-lg font-extrabold text-muted tabular">{i + 1}</span>
                      <Link to={`/recipes/${t.slug}`} className="min-w-0 flex-1 truncate font-bold hover:text-primary-text">{t.titulo}</Link>
                      <span className="inline-flex items-center gap-1 font-bold tabular"><HiStar className="h-4 w-4 text-accent-500" aria-hidden="true" />{formatRating(t.avg_rating)}</span>
                      <span className="w-20 text-right text-sm text-muted tabular">{formatNumber(t.total_ratings)} votos</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <section className="rounded-card border border-line bg-surface p-5" aria-labelledby="top-autores">
              <h2 id="top-autores" className="text-lg">Quienes más publican</h2>
              {data.topUsuarios.length === 0 ? (
                <p className="mt-3 text-muted">Aún no hay recetas publicadas.</p>
              ) : (
                <ol className="mt-3 divide-y divide-line">
                  {data.topUsuarios.map((u, i) => (
                    <li key={u.id} className="flex items-center gap-3 py-3">
                      <span className="w-6 font-display text-lg font-extrabold text-muted tabular">{i + 1}</span>
                      <Avatar {...u} size="sm" alt="" />
                      <Link to={`/perfil/${u.id}`} className="min-w-0 flex-1 truncate font-bold hover:text-primary-text">{u.nombre1} {u.apellido1}</Link>
                      <span className="text-sm text-muted tabular">{formatNumber(u.total_recetas)} {u.total_recetas === 1 ? 'receta' : 'recetas'}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
