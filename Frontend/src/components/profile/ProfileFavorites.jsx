import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineHeart } from 'react-icons/hi';
import { favoritesAPI } from '../../api';
import { RecipeGrid } from '../recipes/RecipeCard';
import EmptyState from '../ui/EmptyState';
import Pagination from '../ui/Pagination';
import Button from '../ui/Button';
import { RecipeGridSkeleton } from '../ui/Skeleton';

const LIMIT = 12;

export default function ProfileFavorites() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: [], total: 0 });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let vivo = true;
    setState((s) => ({ ...s, status: 'loading' }));
    favoritesAPI.getAll({ page, limit: LIMIT })
      .then(({ data }) => vivo && setState({ status: 'ready', data: data.data || [], total: data.total || 0 }))
      .catch(() => vivo && setState({ status: 'error', data: [], total: 0 }));
    return () => { vivo = false; };
  }, [page, retry]);

  if (state.status === 'loading') return <RecipeGridSkeleton count={4} />;
  if (state.status === 'error') {
    return <EmptyState title="No pudimos cargar tus favoritos" message="Revisa tu conexión e inténtalo de nuevo." action={<Button onClick={() => setRetry((r) => r + 1)}>Reintentar</Button>} />;
  }
  if (!state.data.length) {
    return (
      <EmptyState
        icon={HiOutlineHeart}
        title="Todavía no guardas recetas"
        message="Toca Guardar en cualquier receta y la tendrás aquí, a mano, cuando vayas a cocinar."
        action={<Button as={Link} to="/explorar">Explorar recetas</Button>}
      />
    );
  }

  return (
    <>
      <RecipeGrid recipes={state.data} />
      <Pagination page={page} total={state.total} limit={LIMIT} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </>
  );
}
