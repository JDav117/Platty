import RecipeForm from '../components/recipes/RecipeForm';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CreateRecipePage() {
  useDocumentTitle('Publicar receta');
  return (
    <div className="container-page max-w-5xl py-8 md:py-12">
      <h1 className="text-4xl md:text-5xl">Publica una receta</h1>
      <p className="mb-10 mt-3 max-w-prose text-lg text-muted">Fotos, ingredientes y pasos. Lo demás lo pone la comunidad.</p>
      <RecipeForm />
    </div>
  );
}
