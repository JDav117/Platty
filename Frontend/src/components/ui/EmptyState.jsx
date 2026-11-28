import { HiOutlineInbox } from 'react-icons/hi';

// Qué está vacío, por qué importa y una acción para llenarlo. El ícono va
// servido en un plato vacío: el mismo motivo de la portada y la 404.
export default function EmptyState({ icon: Icon = HiOutlineInbox, title, message, action, className = '' }) {
  return (
    <div className={`well flex flex-col items-center px-6 py-12 text-center sm:py-14 ${className}`}>
      <span className="mesa-plato mb-5 grid h-24 w-24 place-items-center rounded-full border-[0.6rem] border-surface bg-cream-200 text-primary-text shadow-card dark:bg-paper-3">
        <Icon className="h-8 w-8" aria-hidden="true" />
      </span>
      <h2 className="text-2xl">{title}</h2>
      {message && <p className="mt-2 max-w-sm text-muted">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
