import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HiOutlineEmojiSad, HiOutlineLockClosed } from 'react-icons/hi';
import { useAuthStore } from '../store/authStore';
import { recipesAPI } from '../api';
import RecipeForm from '../components/recipes/RecipeForm';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { PageSpinner } from '../components/ui/Spinner';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function EditRecipePage() {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const [recipe, setRecipe] = useState(null);
  const [status, setStatus] = useState('loading');
  useDocumentTitle(recipe ? `Editar ${recipe.titulo}` : 'Editar receta');

  useEffect(() => {
    let vivo = true;
    recipesAPI.getById(id)
      .then(({ data }) => {
        if (!vivo) return;
        if (data.data.usuario_id !== user?.id) { setStatus('forbidden'); return; }
        setRecipe(data.data);
        setStatus('ready');
      })
      .catch(() => vivo && setStatus('notfound'));
    return () => { vivo = false; };
  }, [id, user?.id]);

  if (status === 'loading') return <PageSpinner label="Cargando receta" />;

  if (status !== 'ready') {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={status === 'forbidden' ? HiOutlineLockClosed : HiOutlineEmojiSad}
          title={status === 'forbidden' ? 'Esta receta no es tuya' : 'No encontramos la receta'}
          message={status === 'forbidden' ? 'Solo quien la publicó puede editarla.' : 'Puede que la hayan eliminado.'}
          action={<Button as={Link} to="/explorar">Volver a explorar</Button>}
        />
      </div>
    );
  }

  return (
    <div className="container-page max-w-5xl py-8 md:py-12">
      <p className="font-bold text-primary-text">Editar receta</p>
      <h1 className="mb-10 mt-1 text-4xl md:text-5xl">{recipe.titulo}</h1>
      <RecipeForm initialData={recipe} />
    </div>
  );
}
