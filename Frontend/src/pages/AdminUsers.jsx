import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import AdminLayout, { DataTable } from '../components/admin/AdminLayout';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import { Select } from '../components/ui/Field';
import { TableSkeleton } from '../components/ui/Skeleton';
import { formatDate, formatNumber, fullName } from '../utils/formatters';

const LIMIT = 20;

export default function AdminUsers() {
  const me = useAuthStore((s) => s.user);
  const [filters, setFilters] = useState({ search: '', rol: '', estado: '' });
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: [], total: 0 });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: s.data.length ? 'refreshing' : 'loading' }));
    adminAPI.getUsers({ page, limit: LIMIT, ...filters })
      .then(({ data }) => setState({ status: 'ready', data: data.data, total: data.total }))
      .catch((err) => setState({ status: 'error', data: [], total: 0, error: errorMessage(err) }));
  }, [page, filters]);

  useEffect(load, [load]);

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); toast.success(ok); setConfirm(null); load(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const roleChange = (u, rol) => run(() => adminAPI.updateUserRole(u.id, rol), `${fullName(u)} ahora es ${rol === 'admin' ? 'administrador' : 'usuario'}`);

  return (
    <AdminLayout title="Usuarios" description={state.status === 'ready' ? `${formatNumber(state.total)} cuentas` : undefined}>
      <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_10rem]">
        <SearchBar value={filters.search} onSearch={(v) => setFilter('search', v)} placeholder="Nombre o correo" label="Buscar usuarios" />
        <Select aria-label="Rol" value={filters.rol} onChange={(e) => setFilter('rol', e.target.value)}>
          <option value="">Todos los roles</option><option value="usuario">Usuarios</option><option value="admin">Administradores</option>
        </Select>
        <Select aria-label="Estado" value={filters.estado} onChange={(e) => setFilter('estado', e.target.value)}>
          <option value="">Todo estado</option><option value="activos">Activas</option><option value="inactivos">Desactivadas</option>
        </Select>
      </div>

      {state.status === 'loading' ? <TableSkeleton cols={5} /> : state.status === 'error' ? (
        <p className="well p-6 text-muted">{state.error} <button type="button" className="link" onClick={load}>Reintentar</button></p>
      ) : state.data.length === 0 ? (
        <p className="well p-6 text-muted">Ninguna cuenta coincide con esos filtros.</p>
      ) : (
        <DataTable head={['Persona', 'Rol', 'Estado', 'Alta', '']} caption="Usuarios">
          {state.data.map((u) => {
            const yo = u.id === me?.id;
            return (
              <tr key={u.id} className={state.status === 'refreshing' ? 'opacity-60' : ''}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar {...u} size="sm" alt="" />
                    <div className="min-w-0">
                      <Link to={`/perfil/${u.id}`} className="block truncate font-bold hover:text-primary-text">{fullName(u)}{yo && <span className="font-medium text-muted"> (tú)</span>}</Link>
                      <p className="truncate text-muted">{u.email}{!u.email_verified && ' (sin verificar)'}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Select aria-label={`Rol de ${fullName(u)}`} value={u.rol} disabled={yo || busy} onChange={(e) => roleChange(u, e.target.value)} className="w-40 [&_select]:h-9 [&_select]:py-1 [&_select]:text-sm">
                    <option value="usuario">Usuario</option><option value="admin">Administrador</option>
                  </Select>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${u.is_active ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'}`}>
                    {u.is_active ? 'Activa' : 'Desactivada'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(u.created_at)}</td>
                <td className="px-4 py-3">
                  {!yo && (
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setConfirm({ tipo: 'estado', u })}>{u.is_active ? 'Desactivar' : 'Activar'}</Button>
                      <Button size="sm" variant="danger-ghost" onClick={() => setConfirm({ tipo: 'borrar', u })}>Eliminar</Button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </DataTable>
      )}
      <Pagination page={page} total={state.total} limit={LIMIT} onChange={setPage} />

      <ConfirmModal
        isOpen={confirm?.tipo === 'estado'}
        onClose={() => setConfirm(null)}
        loading={busy}
        variant={confirm?.u.is_active ? 'danger' : 'primary'}
        onConfirm={() => run(() => adminAPI.updateUserStatus(confirm.u.id, !confirm.u.is_active), confirm.u.is_active ? 'Cuenta desactivada' : 'Cuenta activada')}
        title={confirm?.u.is_active ? `¿Desactivar a ${fullName(confirm?.u)}?` : `¿Activar a ${fullName(confirm?.u)}?`}
        message={confirm?.u.is_active ? 'Se cerrarán sus sesiones y no podrá entrar hasta que la actives de nuevo.' : 'Podrá volver a iniciar sesión.'}
        confirmText={confirm?.u.is_active ? 'Desactivar' : 'Activar'}
      />
      <ConfirmModal
        isOpen={confirm?.tipo === 'borrar'}
        onClose={() => setConfirm(null)}
        loading={busy}
        onConfirm={() => run(() => adminAPI.deleteUser(confirm.u.id), 'Usuario eliminado')}
        title={`¿Eliminar a ${fullName(confirm?.u)}?`}
        message="Se borran su cuenta, sus recetas con sus fotos, sus comentarios y sus favoritos. No se puede deshacer."
        confirmText="Eliminar"
        requireText="ELIMINAR"
      />
    </AdminLayout>
  );
}
