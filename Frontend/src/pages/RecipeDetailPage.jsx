import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { HiArrowLeft, HiOutlineEmojiSad } from 'react-icons/hi';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { favoritesAPI, ratingsAPI, recipesAPI, shoppingAPI } from '../api';
import { errorMessage } from '../api/axios';
import RecipeDetail from '../components/recipes/RecipeDetail';
import CookingMode from '../components/recipes/CookingMode';
import CommentSection from '../components/comments/CommentSection';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { escalarIngredientes } from '../utils/formatters';

function DetailSkeleton() {
  return (
    <div role="status" className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
      <span className="sr-only">Cargando receta</span>
      <Skeleton className="aspect-[16/10] rounded-tile" />
      <div className="space-y-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}

export default function RecipeDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [recipe, setRecipe] = useState(null);
  const [status, setStatus] = useState('loading');
  const [resumen, setResumen] = useState(null);
  const [isFav, setIsFav] = useState(false);
  const [favCount, setFavCount] = useState(0);
  const [rating, setRating] = useState(0);
  const [rateBusy, setRateBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cooking, setCooking] = useState(false);
  // Personas para las que se cocina: null = las de la receta original. Vive
  // aquí para que el modo cocina muestre las mismas cantidades.
  const [personas, setPersonas] = useState(null);
  useEffect(() => { setPersonas(null); }, [slug]);
  const base = recipe?.porciones || 4;
  const porciones = personas ?? base;
  const servida = useMemo(
    () => (recipe ? { ...recipe, ingredientes: escalarIngredientes(recipe.ingredientes, porciones / base) } : null),
    [recipe, porciones, base]
  );
  useDocumentTitle(recipe?.titulo || 'Receta');

  // Un aviso de comentario abre la receta en #comentarios: se baja hasta
  // ahí cuando la receta (y su sección de comentarios) ya está pintada.
  const { hash } = useLocation();
  useEffect(() => {
    if (status !== 'ready' || !hash) return undefined;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 300);
    return () => clearTimeout(t);
  }, [status, hash]);

  // ¿Esta receta ya está en la lista de compras, y para cuántas personas?
  const [enLista, setEnLista] = useState(null);
  const [agregandoLista, setAgregandoLista] = useState(false);
  useEffect(() => {
    if (!user || !recipe?.id) return undefined;
    let vivo = true;
    shoppingAPI.getAll()
      .then(({ data }) => { if (vivo) setEnLista(data.data.find((f) => f.receta_id === recipe.id)?.porciones ?? null); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [user, recipe?.id]);

  const agregarALista = async () => {
    setAgregandoLista(true);
    try {
      const items = servida.ingredientes.map((i) => ({
        nombre: i.nombre, cantidad: i.unidad === 'al_gusto' ? null : Number(i.cantidad), unidad: i.unidad,
      }));
      const { data } = await shoppingAPI.setReceta(recipe.id, porciones, items);
      setEnLista(porciones);
      toast.success(data.message || 'Agregada a tu lista', { action: { label: 'Ver lista', onClick: () => navigate('/lista') } });
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos agregarla a tu lista.'));
    } finally {
      setAgregandoLista(false);
    }
  };

  useEffect(() => {
    let vivo = true;
    setStatus('loading');
    recipesAPI.getBySlug(slug)
      .then(({ data }) => {
        if (!vivo) return;
        const r = data.data;
        setRecipe(r);
        setIsFav(Boolean(r.es_favorito));
        setFavCount(r.total_favoritos || 0);
        setRating(r.mi_puntaje || 0);
        setStatus('ready');
        ratingsAPI.getByRecipe(r.id).then(({ data: d }) => vivo && setResumen(d.data)).catch(() => {});
      })
      .catch((err) => { if (vivo) setStatus(err.response?.status === 404 ? 'notfound' : 'error'); });
    return () => { vivo = false; };
  }, [slug]);

  const isOwner = Boolean(user && recipe && user.id === recipe.usuario_id);

  // Calificar es optimista: las estrellas cambian al instante y, si falla,
  // vuelven a su valor anterior con un aviso.
  const rate = async (p) => {
    const previo = rating;
    setRating(p);
    setRateBusy(true);
    try {
      const { data } = await ratingsAPI.rate({ receta_id: recipe.id, puntaje: p });
      if (data.resumen) setResumen(data.resumen);
    } catch (err) {
      setRating(previo);
      toast.error(errorMessage(err, 'No pudimos guardar tu calificación.'));
    } finally {
      setRateBusy(false);
    }
  };

  // Guardar también es optimista; el éxito no necesita aviso: el corazón ya lo dice.
  const favorite = async () => {
    const previo = { isFav, favCount };
    setIsFav(!isFav);
    setFavCount((c) => c + (isFav ? -1 : 1));
    try {
      const { data } = await favoritesAPI.toggle(recipe.id);
      setIsFav(data.favorito);
      if (typeof data.total === 'number') setFavCount(data.total);
    } catch (err) {
      setIsFav(previo.isFav);
      setFavCount(previo.favCount);
      toast.error(errorMessage(err, 'No pudimos guardar el cambio.'), { action: { label: 'Reintentar', onClick: favorite } });
    }
  };

  const del = async () => {
    setDeleting(true);
    try {
      await recipesAPI.delete(recipe.id);
      toast.success('Receta eliminada');
      navigate('/perfil', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos eliminar la receta.'));
      setDeleting(false);
    }
  };

  return (
    <div className="container-page py-6 md:py-10">
      <Link to="/explorar" viewTransition className="-ml-2 mb-6 inline-flex h-10 items-center gap-2 rounded-control px-2 font-bold text-muted transition-colors duration-short hover:bg-paper-2 hover:text-fg">
        <HiArrowLeft className="h-5 w-5" aria-hidden="true" />Explorar
      </Link>

      {status === 'loading' && <DetailSkeleton />}

      {status === 'notfound' && (
        <EmptyState
          icon={HiOutlineEmojiSad}
          title="Esta receta ya no está"
          message="Puede que la hayan eliminado o que el enlace esté mal escrito."
          action={<Button as={Link} to="/explorar">Ver otras recetas</Button>}
        />
      )}

      {status === 'error' && (
        <EmptyState
          icon={HiOutlineEmojiSad}
          title="No pudimos abrir la receta"
          message="Revisa tu conexión e inténtalo de nuevo."
          action={<Button onClick={() => window.location.reload()}>Recargar</Button>}
        />
      )}

      {status === 'ready' && recipe && (
        <>
          <RecipeDetail
            recipe={servida}
            porciones={porciones}
            porcionesBase={base}
            onPorciones={(n) => setPersonas(n === base ? null : n)}
            enLista={enLista}
            onAgregarLista={user ? agregarALista : undefined}
            agregandoLista={agregandoLista}
            resumen={resumen}
            rating={rating}
            rateBusy={rateBusy}
            onRate={rate}
            onFavorite={favorite}
            isFavorito={isFav}
            favCount={favCount}
            isOwner={isOwner}
            canInteract={Boolean(user)}
            onEdit={() => navigate(`/editar-receta/${recipe.id}`)}
            onDelete={() => setConfirmDelete(true)}
            onCook={() => setCooking(true)}
          />
          <div className="mt-16">
            <CommentSection recetaId={recipe.id} recipeOwnerId={recipe.usuario_id} />
          </div>
          <CookingMode open={cooking} onClose={() => setCooking(false)} recipe={servida} porciones={porciones} />
          <ConfirmModal
            isOpen={confirmDelete}
            onClose={() => setConfirmDelete(false)}
            onConfirm={del}
            loading={deleting}
            title="¿Eliminar esta receta?"
            message={`“${recipe.titulo}” se borrará con sus fotos, calificaciones y comentarios. No se puede deshacer.`}
            confirmText="Eliminar receta"
          />
        </>
      )}
    </div>
  );
}
