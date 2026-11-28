import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../utils/formatters';

// Una cifra real que cuenta desde cero al aparecer (600 ms, solo
// requestAnimationFrame). Con "reducir movimiento" aparece ya completa.
export default function CountUp({ value = 0, format = formatNumber, duration = 600 }) {
  const [shown, setShown] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return undefined; }
    const start = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration);
      setShown(target * (1 - (1 - p) ** 3));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);
  return <span aria-label={format(value)}><span aria-hidden="true">{format(Number.isInteger(Number(value)) ? Math.round(shown) : shown)}</span></span>;
}
