import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HiOutlineChatAlt2 } from 'react-icons/hi';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/authStore';
import { commentsAPI } from '../../api';
import { errorMessage } from '../../api/axios';
import CommentItem from './CommentItem';
import CommentForm from './CommentForm';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import { Skeleton } from '../ui/Skeleton';
import { formatNumber } from '../../utils/formatters';

export default function CommentSection({ recetaId, recipeOwnerId }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const [comentarios, setComentarios] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalTodos, setTotalTodos] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('loading');
  const [loadingMore, setLoadingMore] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canModerate = Boolean(user && (user.rol === 'admin' || user.id === recipeOwnerId));

  const load = useCallback(async (p = 1) => {
    if (p === 1) setStatus((s) => (s === 'ready' ? s : 'loading')); else setLoadingMore(true);
    try {
      const { data } = await commentsAPI.getByRecipe(recetaId, { page: p, limit: 10 });
      setComentarios((prev) => (p === 1 ? data.data : [...prev, ...data.data]));
      setTotal(data.total);
      setTotalTodos(data.total_con_respuestas ?? data.total);
      setPage(p);
      setStatus('ready');
    } catch (err) {
      if (p === 1) setStatus('error');
      else toast.error(errorMessage(err, 'No pudimos cargar más comentarios.'));
    } finally {
      setLoadingMore(false);
    }
  }, [recetaId]);

  useEffect(() => { load(1); }, [load]);

  const add = async (contenido, parent_id = null) => {
    try {
      await commentsAPI.create({ receta_id: recetaId, contenido, parent_id });
      await load(1);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos publicar tu comentario.'));
      return false;
    }
  };

  const upd = async (id, contenido) => {
    try {
      await commentsAPI.update(id, { contenido });
      await load(1);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos guardar el cambio.'));
      return false;
    }
  };

  const del = async () => {
    setDeleting(true);
    try {
      await commentsAPI.delete(deleteId);
      setDeleteId(null);
      await load(1);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos eliminar el comentario.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="comentarios" className="border-t border-line pt-10">
      <h2 id="comentarios" className="text-2xl">
        Comentarios {status === 'ready' && <span className="font-sans text-lg font-bold text-muted tabular">{formatNumber(totalTodos)}</span>}
      </h2>

      <div className="mt-5 max-w-2xl">
        {user ? (
          <div className="flex gap-3">
            <div className="flex-1">
              <CommentForm onSubmit={(c) => add(c)} placeholder="Cuenta cómo te quedó, o pregunta algo" />
            </div>
          </div>
        ) : (
          <p className="well p-4 text-muted"><Link to="/login" state={{ from: location }} className="link font-bold">Inicia sesión</Link> para comentar.</p>
        )}

        <div className="mt-8">
          {status === 'loading' && (
            <div className="space-y-6" aria-hidden="true">
              {[0, 1].map((i) => (
                <div key={i} className="flex gap-3"><Skeleton className="h-10 w-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-full" /></div></div>
              ))}
            </div>
          )}

          {status === 'error' && (
            <p className="text-muted">No pudimos cargar los comentarios. <button type="button" className="link" onClick={() => load(1)}>Intentar de nuevo</button></p>
          )}

          {status === 'ready' && comentarios.length === 0 && (
            <p className="flex items-center gap-2 text-muted"><HiOutlineChatAlt2 className="h-5 w-5" aria-hidden="true" />Nadie ha comentado todavía.</p>
          )}

          {status === 'ready' && comentarios.length > 0 && (
            <ul className="space-y-7">
              {comentarios.map((co) => (
                <CommentItem
                  key={co.id}
                  comment={co}
                  currentUser={user}
                  canModerate={canModerate}
                  onReply={(c) => add(c, co.id)}
                  onDelete={setDeleteId}
                  onUpdate={upd}
                />
              ))}
            </ul>
          )}

          {comentarios.length < total && (
            <div className="mt-8">
              <Button variant="secondary" size="sm" onClick={() => load(page + 1)} loading={loadingMore}>Ver más comentarios</Button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={del}
        loading={deleting}
        title="¿Eliminar el comentario?"
        message="Se borrará junto con sus respuestas. No se puede deshacer."
        confirmText="Eliminar"
      />
    </section>
  );
}
