import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
      </div>
      <section aria-labelledby="recetas-de" className="mt-12">
        <h2 id="recetas-de" className="mb-6 text-2xl">Recetas de {perfil.nombre1}</h2>
        {authUser ? (
          <ProfileRecipes userId={perfil.id} nombre={perfil.nombre1} />
        ) : (
          <p className="well p-6 text-muted">
            <Link to="/login" className="link">Inicia sesión</Link> o <Link to="/register" className="link">crea una cuenta</Link> para ver sus recetas.
          </p>
        )}
      </section>
    </div>
  );
}
