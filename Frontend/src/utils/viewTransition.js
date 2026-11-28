import { flushSync } from 'react-dom';

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Envuelve un cambio de estado en una transición de vista cuando el navegador
// la soporta; si no, el cambio ocurre al instante (mejora progresiva).
export const withViewTransition = (update) => {
  if (typeof document === 'undefined' || !document.startViewTransition || reduceMotion()) {
    update();
    return null;
  }
  return document.startViewTransition(() => flushSync(update));
};
