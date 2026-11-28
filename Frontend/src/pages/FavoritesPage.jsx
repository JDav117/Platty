import ProfileFavorites from '../components/profile/ProfileFavorites';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function FavoritesPage() {
  useDocumentTitle('Favoritos');
  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="text-3xl md:text-4xl">Tus favoritas</h1>
      <p className="mb-8 mt-2 text-muted">Las recetas que guardaste, de la más reciente a la más antigua.</p>
      <ProfileFavorites />
    </div>
  );
}
