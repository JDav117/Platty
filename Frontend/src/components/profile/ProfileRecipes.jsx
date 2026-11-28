import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineBookOpen } from 'react-icons/hi';
import { recipesAPI } from '../../api';
import { RecipeGrid } from '../recipes/RecipeCard';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';
import Button from '../ui/Button';
import { RecipeGridSkeleton } from '../ui/Skeleton';

const LIMIT = 12;

export default function ProfileRecipes({ userId, own = false, nombre = '' }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: [], total: 0 });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!userId) return undefined;
    let vivo = true;
    setState((s) => ({ ...s, status: 'loading' }));
    recipesAPI.getByUser(userId, { page, limit: LIMIT })
      .then(({ data }) => vivo && setState({ status: 'ready', data: data.data || [], total: data.total || 0 }))
      .catch(() => vivo && setState({ status: 'error', data: [], total: 0 }));
    return () => { vivo = false; };
  }, [userId, page, retry]);

  if (state.status === 'loading') return <RecipeGridSkeleton count={4} />;
  if (state.status === 'error') return <EmptyState title="No pudimos cargar las recetas" message="Revisa tu conexión e inténtalo de nuevo." action={<Button onClick={() => setRetry((r) => r + 1)}>Reintentar</Button>} />;
  if (!state.data.length) {
    return own ? (
      <EmptyState
        icon={HiOutlineBookOpen}
        title="Aún no publicas recetas"
        message="Esa receta que todos te piden: súbela con fotos y pasos, y queda aquí."
        action={<Button as={Link} to="/crear-receta">Publicar mi primera receta</Button>}
      />
    ) : (
      <EmptyState icon={HiOutlineBookOpen} title={`${nombre || 'Esta persona'} aún no publica recetas`} />
    );
  }

  return (
    <>
      <RecipeGrid recipes={state.data} showAuthor={false} />
      <Pagination page={page} total={state.total} limit={LIMIT} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </>
  );
}
