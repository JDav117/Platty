import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HiOutlineEye } from 'react-icons/hi';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { usersAPI } from '../api';
import { errorMessage } from '../api/axios';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProfileInfo from '../components/profile/ProfileInfo';
import ProfileRecipes from '../components/profile/ProfileRecipes';
import ProfileFavorites from '../components/profile/ProfileFavorites';
import ProfileSettings from '../components/profile/ProfileSettings';
import Tabs, { TabPanel } from '../components/ui/Tabs';
import { PageSpinner } from '../components/ui/Spinner';
import useDocumentTitle from '../hooks/useDocumentTitle';

const TABS = [
  { key: 'recetas', label: 'Mis recetas' },
  { key: 'favoritos', label: 'Favoritos' },
  { key: 'info', label: 'Información' },
  { key: 'configuracion', label: 'Seguridad' },
];

export default function ProfilePage() {
  useDocumentTitle('Mi perfil');
  const authUser = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  // La pestaña vive en la URL: el menú puede enlazar a /perfil?tab=configuracion.
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'recetas';
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(() => {
    if (!authUser?.id) return;
    usersAPI.getPublicProfile(authUser.id).then(({ data }) => setStats(data.data.stats)).catch(() => {});
  }, [authUser?.id]);

  useEffect(() => {
    usersAPI.getProfile().then(({ data }) => setProfile(data.data)).catch(() => setProfile(authUser));
    loadStats();
  }, [loadStats]); // eslint-disable-line react-hooks/exhaustive-deps

  const onAvatar = async (file) => {
    try {
      const { data } = await usersAPI.updateAvatar(file);
      setProfile((p) => ({ ...p, avatar_url: data.data.avatar_url }));
      updateUser({ avatar_url: data.data.avatar_url });
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos cambiar tu foto.'));
    }
  };

  if (!profile) return <PageSpinner label="Cargando tu perfil" />;

  return (
    <div className="container-page py-8 md:py-12">
      <div className="relative">
        <ProfileHeader user={profile} stats={stats} editable onAvatar={onAvatar} />
        <Link to={`/perfil/${profile.id}`} className="absolute right-3 top-3 z-raised inline-flex h-10 items-center gap-2 rounded-control bg-surface/80 px-3 font-bold text-fg transition-colors duration-short hover:bg-surface">
          <HiOutlineEye className="h-5 w-5" aria-hidden="true" />Ver como visitante
        </Link>
      </div>

      <div className="mt-10">
        <Tabs
          label="Secciones del perfil"
          idPrefix="perfil"
          tabs={TABS.map((t) => (t.key === 'recetas' && stats ? { ...t, count: stats.recetas } : t))}
          active={tab}
          onChange={(k) => setParams(k === 'recetas' ? {} : { tab: k }, { replace: true })}
        />
        <TabPanel id="recetas" idPrefix="perfil" active={tab}><ProfileRecipes userId={profile.id} own /></TabPanel>
        <TabPanel id="favoritos" idPrefix="perfil" active={tab}><ProfileFavorites /></TabPanel>
        <TabPanel id="info" idPrefix="perfil" active={tab}><ProfileInfo user={profile} onSaved={(u) => setProfile((p) => ({ ...p, ...u }))} /></TabPanel>
        <TabPanel id="configuracion" idPrefix="perfil" active={tab}><ProfileSettings tienePassword={profile.tiene_contraseña !== false} /></TabPanel>
      </div>
    </div>
  );
}
