import { useEffect, useId, useRef, useState } from 'react';
import { HiX } from 'react-icons/hi';

// <dialog> nativo con showModal(): el navegador da el foco atrapado, la
// página inerte, Esc y la devolución del foco al botón que lo abrió.
// Antes era un <div> fijo sin foco, sin Esc y sin semántica de diálogo.
export default function Modal({ isOpen, onClose, title, description, children, size = 'md', dismissable = true }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  // El contenido sigue montado mientras dura la animación de salida.
  const [mounted, setMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) { setMounted(true); return undefined; }
    const t = setTimeout(() => setMounted(false), 260);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !mounted) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      // React no emite el atributo autofocus; se marca con data-autofocus y
      // se enfoca después de abrir (en destructivas, la opción segura).
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen, mounted]);

  // Clic fuera del panel cierra donde `closedby` aún no existe. Se mira la
  // posición del puntero, no el target: el <dialog> también es el target de
  // su propio padding.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !dismissable || 'closedBy' in HTMLDialogElement.prototype) return undefined;
    let pressedOutside = false;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e) => { pressedOutside = outside(e); };
    const up = (e) => { if (pressedOutside && outside(e)) onClose?.(); };
    dialog.addEventListener('pointerdown', down);
    dialog.addEventListener('pointerup', up);
    return () => {
      dialog.removeEventListener('pointerdown', down);
      dialog.removeEventListener('pointerup', up);
    };
  }, [dismissable, onClose, mounted]);

  if (!mounted) return null;

  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };

  return (
    <dialog
      ref={ref}
      className={`sheet ${sizes[size]}`}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      closedby={dismissable ? 'any' : 'closerequest'}
      onClose={() => { if (isOpen) onClose?.(); }}
      onCancel={(e) => { if (!dismissable) e.preventDefault(); }}
    >
      <div className="p-6 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 id={titleId} className="text-xl">{title}</h1>
            {description && <p id={descId} className="mt-1.5 text-muted">{description}</p>}
          </div>
          {dismissable && (
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-control text-muted transition-colors duration-short hover:bg-paper-2 hover:text-fg"
              aria-label="Cerrar"
            >
              <HiX className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
