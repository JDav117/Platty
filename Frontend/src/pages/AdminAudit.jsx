import { useEffect, useState } from 'react';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import AdminLayout, { DataTable } from '../components/admin/AdminLayout';
import Pagination from '../components/ui/Pagination';
import { Select } from '../components/ui/Field';
import { TableSkeleton } from '../components/ui/Skeleton';
import { formatDateTime, formatNumber } from '../utils/formatters';

const LIMIT = 30;
const ACCION = {
  CREATE: { label: 'Creó', cls: 'bg-success-soft text-success' },
  UPDATE: { label: 'Editó', cls: 'bg-primary-soft text-primary-text' },
  DELETE: { label: 'Eliminó', cls: 'bg-danger-soft text-danger' },
};
const ENTIDAD = { usuarios: 'Usuario', recetas: 'Receta', categorias: 'Categoría' };

// Resume los detalles guardados en una frase legible.
const detalle = (a) => {
  const d = a.detalles || {};
  if (d.titulo) return d.titulo;
  if (d.nombre) return d.nombre;
  if (d.nuevo_rol) return `${d.email || ''} pasó a ${d.nuevo_rol === 'admin' ? 'administrador' : 'usuario'}`.trim();
  if (typeof d.is_active === 'boolean') return `${d.email || ''} ${d.is_active ? 'activada' : 'desactivada'}`.trim();
  if (d.email) return d.email;
  return '';
};

export default function AdminAudit() {
  const [filters, setFilters] = useState({ accion: '', entidad: '' });
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: [], total: 0 });

  useEffect(() => {
    let vivo = true;
    setState((s) => ({ ...s, status: s.data.length ? 'refreshing' : 'loading' }));
    adminAPI.getAuditLog({ page, limit: LIMIT, ...filters })
      .then(({ data }) => vivo && setState({ status: 'ready', data: data.data, total: data.total }))
      .catch((err) => vivo && setState({ status: 'error', data: [], total: 0, error: errorMessage(err) }));
    return () => { vivo = false; };
  }, [page, filters]);

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  return (
    <AdminLayout title="Auditoría" description={state.status === 'ready' ? `${formatNumber(state.total)} movimientos registrados` : 'Quién cambió qué, y cuándo.'}>
      <div className="mb-4 flex flex-wrap gap-3">
        <Select aria-label="Acción" value={filters.accion} onChange={(e) => setFilter('accion', e.target.value)} className="w-44">
          <option value="">Toda acción</option><option value="CREATE">Creaciones</option><option value="UPDATE">Ediciones</option><option value="DELETE">Eliminaciones</option>
        </Select>
        <Select aria-label="Entidad" value={filters.entidad} onChange={(e) => setFilter('entidad', e.target.value)} className="w-44">
          <option value="">Todo tipo</option><option value="usuarios">Usuarios</option><option value="recetas">Recetas</option><option value="categorias">Categorías</option>
        </Select>
      </div>

      {state.status === 'loading' ? <TableSkeleton cols={5} /> : state.status === 'error' ? (
        <p className="well p-6 text-muted">{state.error}</p>
      ) : state.data.length === 0 ? (
        <p className="well p-6 text-muted">No hay movimientos con esos filtros.</p>
      ) : (
        <DataTable head={['Fecha', 'Quién', 'Acción', 'Sobre', 'IP']} caption="Registro de auditoría">
          {state.data.map((a) => (
            <tr key={a.id} className={state.status === 'refreshing' ? 'opacity-60' : ''}>
              <td className="whitespace-nowrap px-4 py-3 tabular text-muted">{formatDateTime(a.created_at)}</td>
              <td className="px-4 py-3 font-bold">{a.usuario_nombre}</td>
              <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${ACCION[a.accion]?.cls || ''}`}>{ACCION[a.accion]?.label || a.accion}</span></td>
              <td className="px-4 py-3">
                <span className="font-bold">{ENTIDAD[a.entidad] || a.entidad}</span>
                {a.entidad_id && <span className="text-muted tabular"> n.º {a.entidad_id}</span>}
                {detalle(a) && <p className="max-w-xs truncate text-muted">{detalle(a)}</p>}
              </td>
              <td className="px-4 py-3 text-muted tabular">{a.ip || 'Sin dato'}</td>
            </tr>
          ))}
        </DataTable>
      )}
      <Pagination page={page} total={state.total} limit={LIMIT} onChange={setPage} />
    </AdminLayout>
  );
}
