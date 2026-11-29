import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { HiCheck, HiOutlineUserAdd } from 'react-icons/hi';
import { toast } from 'sonner';
import { errorMessage } from '../api/axios';
import { HiOutlineEmojiSad } from 'react-icons/hi';
import { useAuthStore } from '../store/authStore';
import { usersAPI } from '../api';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProfileRecipes from '../components/profile/ProfileRecipes';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { PageSpinner } from '../components/ui/Spinner';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { fullName } from '../utils/formatters';

// El perfil que ve cualquiera: antes /perfil/:id mostraba una pantalla vacía
// porque solo existía el perfil propio.
export default function PublicProfilePage() {
  const { userId } = useParams();
  const authUser = useAuthStore((s) => s.user);
  const [perfil, setPerfil] = useState(null);
  const [status, setStatus] = useState('loading');
  const [siguiendoBusy, setSiguiendoBusy] = useState(false);
  const location = useLocation();

  // Seguir o dejar de seguir: el botón cambia al instante y el contador se
  // corrige con lo que responde el servidor.
  const alternarSeguir = async () => {
    const antes = perfil;
    const sigue = !perfil.lo_sigo;
    setPerfil((p) => ({ ...p, lo_sigo: sigue, stats: { ...p.stats, seguidores: (p.stats.seguidores || 0) + (sigue ? 1 : -1) } }));
    setSiguiendoBusy(true);
    try {
      const { data } = await usersAPI.follow(perfil.id);
      setPerfil((p) => ({ ...p, lo_sigo: data.siguiendo, stats: { ...p.stats, seguidores: data.seguidores } }));
    } catch (err) {
      setPerfil(antes);
      toast.error(errorMessage(err, 'No pudimos actualizar a quién sigues.'));
    } finally {
      setSiguiendoBusy(false);
    }
  };
  useDocumentTitle(perfil ? fullName(perfil) : 'Perfil');

  useEffect(() => {
    let vivo = true;
    setStatus('loading');
    usersAPI.getPublicProfile(userId)
      .then(({ data }) => { if (vivo) { setPerfil(data.data); setStatus('ready'); } })
      .catch(() => vivo && setStatus('notfound'));
    return () => { vivo = false; };
  }, [userId]);

  if (status === 'loading') return <PageSpinner label="Cargando perfil" />;
  if (status === 'notfound') {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={HiOutlineEmojiSad}
          title="Este perfil no está disponible"
          message="La cuenta no existe o fue desactivada."
          action={<Button as={Link} to="/">Volver al inicio</Button>}
        />
      </div>
    );
  }

  const esPropio = authUser && String(authUser.id) === String(userId);

  return (
    <div className="container-page py-8 md:py-12">
      <div className="relative">
        <ProfileHeader user={perfil} stats={perfil.stats} />
        {esPropio && <Button as={Link} to="/perfil" variant="secondary" size="sm" className="absolute right-3 top-3 z-raised bg-surface/80">Editar mi perfil</Button>}
        {!esPropio && authUser && (
          <Button
            onClick={alternarSeguir}
            disabled={siguiendoBusy}
            variant={perfil.lo_sigo ? 'secondary' : 'primary'}
            size="sm"
            aria-pressed={perfil.lo_sigo}
            className={`absolute right-3 top-3 z-raised ${perfil.lo_sigo ? 'bg-surface/80' : ''}`}
          >
            {perfil.lo_sigo ? <HiCheck className="h-4 w-4" aria-hidden="true" /> : <HiOutlineUserAdd className="h-4 w-4" aria-hidden="true" />}
            {perfil.lo_sigo ? 'Siguiendo' : 'Seguir'}
          </Button>
        )}
        {!authUser && (
          <Button as={Link} to="/login" state={{ from: location }} size="sm" className="absolute right-3 top-3 z-raised">
            <HiOutlineUserAdd className="h-4 w-4" aria-hidden="true" />Seguir
          </Button>
        )}
      </div>
      <section aria-labelledby="recetas-de" className="mt-12">
        <h2 id="recetas-de" className="mb-6 text-2xl">Recetas de {perfil.nombre1}</h2>
        <ProfileRecipes userId={perfil.id} nombre={perfil.nombre1} />
      </section>
    </div>
  );
}
