import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiStar } from 'react-icons/hi';
import { toast } from 'sonner';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import AdminLayout, { DataTable } from '../components/admin/AdminLayout';
import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import Pagination from '../components/ui/Pagination';
import SearchBar from '../components/ui/SearchBar';
import { TableSkeleton } from '../components/ui/Skeleton';
import { formatDate, formatNumber, formatRating } from '../utils/formatters';

const LIMIT = 20;

export default function AdminRecipes() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: [], total: 0 });
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: s.data.length ? 'refreshing' : 'loading' }));
    adminAPI.getRecipes({ page, limit: LIMIT, search })
      .then(({ data }) => setState({ status: 'ready', data: data.data, total: data.total }))
      .catch((err) => setState({ status: 'error', data: [], total: 0, error: errorMessage(err) }));
  }, [page, search]);

  useEffect(load, [load]);

  const borrar = async () => {
    setBusy(true);
    try { await adminAPI.deleteRecipe(del.id); toast.success('Receta eliminada'); setDel(null); load(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <AdminLayout title="Recetas" description={state.status === 'ready' ? `${formatNumber(state.total)} publicadas` : undefined}>
      <SearchBar value={search} onSearch={(v) => { setSearch(v); setPage(1); }} placeholder="Título o autor" label="Buscar recetas" className="mb-4 max-w-md" />

      {state.status === 'loading' ? <TableSkeleton cols={5} /> : state.status === 'error' ? (
        <p className="well p-6 text-muted">{state.error} <button type="button" className="link" onClick={load}>Reintentar</button></p>
      ) : state.data.length === 0 ? (
        <p className="well p-6 text-muted">{search ? `Ninguna receta coincide con “${search}”.` : 'Todavía no hay recetas.'}</p>
      ) : (
        <DataTable head={['Receta', 'Autor', 'Calificación', 'Comentarios', 'Publicada', '']} caption="Recetas">
          {state.data.map((r) => (
            <tr key={r.id} className={state.status === 'refreshing' ? 'opacity-60' : ''}>
              <td className="px-4 py-3">
                <Link to={`/recipes/${r.slug}`} className="font-bold hover:text-primary-text">{r.titulo}</Link>
                <p className="text-muted">{r.categoria || 'Sin categoría'}</p>
              </td>
              <td className="px-4 py-3"><Link to={`/perfil/${r.usuario_id}`} className="hover:text-primary-text">{r.creador_nombre}</Link></td>
              <td className="px-4 py-3 tabular">
                {Number(r.total_ratings) > 0
                  ? <span className="inline-flex items-center gap-1 font-bold"><HiStar className="h-4 w-4 text-accent-500" aria-hidden="true" />{formatRating(r.avg_rating)}<span className="font-medium text-muted">({formatNumber(r.total_ratings)})</span></span>
                  : <span className="text-muted">Sin votos</span>}
              </td>
              <td className="px-4 py-3 tabular">{formatNumber(r.total_comentarios)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(r.created_at)}</td>
              <td className="px-4 py-3 text-right"><Button size="sm" variant="danger-ghost" onClick={() => setDel(r)}>Eliminar</Button></td>
            </tr>
          ))}
        </DataTable>
      )}
      <Pagination page={page} total={state.total} limit={LIMIT} onChange={setPage} />

      <ConfirmModal
        isOpen={Boolean(del)}
        onClose={() => setDel(null)}
        onConfirm={borrar}
        loading={busy}
        title={`¿Eliminar “${del?.titulo}”?`}
        message="Se borra con sus fotos, calificaciones y comentarios. Queda registrado en la auditoría."
        confirmText="Eliminar receta"
      />
    </AdminLayout>
  );
}
