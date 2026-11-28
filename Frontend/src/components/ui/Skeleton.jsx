// Esqueletos con la forma de lo que viene: la cuadrícula no salta al cargar.
export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}

export function RecipeCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[4/3] rounded-card" />
      <Skeleton className="mt-3 h-5 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/2" />
    </div>
  );
}

export function RecipeGridSkeleton({ count = 8 }) {
  return (
    <div role="status" className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] sm:gap-x-5 sm:gap-y-9">
      <span className="sr-only">Cargando recetas</span>
      {Array.from({ length: count }, (_, i) => <RecipeCardSkeleton key={i} />)}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 4 }) {
  return (
    <div role="status" className="space-y-3 p-4">
      <span className="sr-only">Cargando</span>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }, (__, c) => <Skeleton key={c} className="h-5 flex-1" />)}
        </div>
      ))}
    </div>
  );
}
