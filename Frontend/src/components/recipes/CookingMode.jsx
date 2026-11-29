import { useCallback, useEffect, useRef, useState } from 'react';
import { HiArrowLeft, HiArrowRight, HiCheck, HiX } from 'react-icons/hi';
import Button from '../ui/Button';
import { formatIngrediente } from '../../utils/formatters';

// Modo cocina: un paso a la vez en letra grande, con flechas del teclado y la
// pantalla encendida (Screen Wake Lock) mientras está abierto: nadie quiere
// tocar el teléfono con las manos en la masa.
export default function CookingMode({ open, onClose, recipe, porciones }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [verIngredientes, setVerIngredientes] = useState(false);
  const [wakeLock, setWakeLock] = useState('off');
  const pasos = recipe?.pasos || [];
  const total = pasos.length;
  const ultimo = i === total - 1;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setI(0); setVerIngredientes(false); }
    if (!open && d.open) d.close();
  }, [open]);

  // Pide mantener la pantalla encendida y lo vuelve a pedir si la pestaña
  // regresa al frente (el sistema lo suelta al cambiar de app).
  useEffect(() => {
    if (!open || !('wakeLock' in navigator)) return undefined;
    let lock = null;
    let activo = true;
    const pedir = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
        if (activo) setWakeLock('on');
        lock.addEventListener('release', () => activo && setWakeLock('off'));
      } catch {
        if (activo) setWakeLock('off');
      }
    };
    const alVolver = () => { if (document.visibilityState === 'visible') pedir(); };
    pedir();
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      activo = false;
      document.removeEventListener('visibilitychange', alVolver);
      lock?.release().catch(() => {});
    };
  }, [open]);

  const go = useCallback((n) => {
    if (n < 0 || n >= total) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  }, [i, total]);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  };


  return (
    <dialog
      ref={ref}
      onClose={() => open && onClose()}
      onKeyDown={onKey}
      aria-labelledby="cooking-title"
      className="sheet m-0 h-dvh max-h-none w-full max-w-none rounded-none border-0 bg-paper"
    >
      {open && recipe && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-8">
            <div className="min-w-0">
              <p className="text-sm font-bold text-primary-text">Modo cocina</p>
              <h1 id="cooking-title" className="truncate text-xl">{recipe.titulo}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setVerIngredientes((v) => !v)} aria-expanded={verIngredientes}>
                {verIngredientes ? 'Ver pasos' : 'Ingredientes'}
              </Button>
              <button type="button" onClick={onClose} aria-label="Salir del modo cocina" className="grid h-11 w-11 place-items-center rounded-control hover:bg-paper-2">
                <HiX className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Progreso: escala en X, nunca width. */}
          <div className="h-1.5 bg-paper-2" role="progressbar" aria-label="Progreso de la receta" aria-valuemin={1} aria-valuemax={total} aria-valuenow={i + 1}>
            <div className="h-full origin-left bg-primary transition-transform duration-long ease-out" style={{ transform: `scaleX(${total ? (i + 1) / total : 0})` }} />
          </div>

          <div className="flex-1 overflow-y-auto">
            {verIngredientes ? (
              <ul className="mx-auto max-w-2xl divide-y divide-line px-6 py-8">
                {porciones && <li className="pb-4 text-lg text-muted">Cantidades para {porciones === 1 ? '1 persona' : `${porciones} personas`}</li>}
                {recipe.ingredientes.map((ing) => (
                  <li key={ing.id} className="flex items-baseline gap-4 py-4 text-xl">
                    <span className="min-w-28 shrink-0 font-display font-extrabold tabular text-primary-text">
                      {formatIngrediente(ing.cantidad, ing.unidad)}
                    </span>
                    <span>{ing.nombre}</span>
                  </li>
                ))}
              </ul>
            ) : total === 0 ? (
              <p className="p-8 text-center text-muted">Esta receta no tiene pasos.</p>
            ) : (
              <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-10">
                <p className="font-display text-lg font-extrabold text-muted tabular" aria-live="polite">
                  Paso {i + 1} de {total}
                </p>
                <p key={i} className="mt-4 animate-slide-in text-2xl leading-snug sm:text-4xl sm:leading-tight" style={{ '--from': `${dir * 32}px` }}>
                  {pasos[i].descripcion}
                </p>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
            <Button variant="secondary" size="lg" onClick={() => go(i - 1)} disabled={i === 0 || verIngredientes}>
              <HiArrowLeft className="h-5 w-5" aria-hidden="true" /><span className="hidden sm:inline">Anterior</span>
            </Button>
            <p className="hidden text-sm text-muted sm:block">
              {wakeLock === 'on' ? 'La pantalla se mantiene encendida.' : 'Usa las flechas del teclado para avanzar.'}
            </p>
            {ultimo ? (
              <Button variant="cta" size="lg" onClick={onClose}>
                <HiCheck className="h-5 w-5" aria-hidden="true" />Terminé
              </Button>
            ) : (
              <Button size="lg" onClick={() => go(i + 1)} disabled={verIngredientes || total === 0}>
                Siguiente<HiArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
}
