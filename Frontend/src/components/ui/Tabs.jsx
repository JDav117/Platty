import { useLayoutEffect, useRef, useState } from 'react';

// Pestañas con el patrón ARIA (flechas para moverse, Inicio/Fin). El
// indicador se desliza con transform (translate + scaleX), nunca con width.
export default function Tabs({ tabs, active, onChange, label, idPrefix = 'tab' }) {
  const list = useRef(null);
  const [bar, setBar] = useState({ x: 0, w: 0 });

  useLayoutEffect(() => {
    const el = list.current?.querySelector(`[data-key="${active}"]`);
    if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
  }, [active, tabs.length]);

  const onKey = (e) => {
    const i = tabs.findIndex((t) => t.key === active);
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    onChange(tabs[n].key);
    list.current?.querySelector(`[data-key="${tabs[n].key}"]`)?.focus();
  };

  return (
    <div className="relative overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div ref={list} role="tablist" aria-label={label} onKeyDown={onKey} className="relative flex gap-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            data-key={t.key}
            id={`${idPrefix}-${t.key}`}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            aria-controls={`${idPrefix}-panel-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            onClick={() => onChange(t.key)}
            className={`h-12 shrink-0 whitespace-nowrap rounded-t-control px-4 font-bold transition-colors duration-short ${active === t.key ? 'text-primary-text' : 'text-muted hover:text-fg'}`}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 text-sm font-medium tabular opacity-75">{t.count}</span>}
          </button>
        ))}
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[3px] w-px origin-left rounded-full bg-primary transition-transform duration-short ease-out"
          style={{ transform: `translateX(${bar.x}px) scaleX(${bar.w})` }}
        />
      </div>
    </div>
  );
}

export function TabPanel({ id, idPrefix = 'tab', active, children }) {
  if (active !== id) return null;
  return (
    <div role="tabpanel" id={`${idPrefix}-panel-${id}`} aria-labelledby={`${idPrefix}-${id}`} tabIndex={0} className="pt-8 outline-none">
      {children}
    </div>
  );
}
