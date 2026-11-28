import { useEffect, useId, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber } from '../../utils/formatters';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Lee un token de :root y lo devuelve como color usable en un atributo SVG.
const token = (name) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return v ? `oklch(${v})` : 'currentColor';
};

function useThemeColors() {
  const [c, setC] = useState(() => ({ bar: token('chart-1'), grid: token('line'), text: token('muted') }));
  useEffect(() => {
    const obs = new MutationObserver(() => setC({ bar: token('chart-1'), grid: token('line'), text: token('muted') }));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return c;
}

function TooltipBox({ active, payload, unidad }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-sm shadow-lift">
      <p className="font-bold capitalize">{d.etiquetaLarga}</p>
      <p className="tabular text-muted">{formatNumber(d.total)} {d.total === 1 ? unidad[0] : unidad[1]}</p>
    </div>
  );
}

// Una serie por gráfica (sin leyenda: el título la nombra), barras finas con
// el extremo redondeado sobre la línea base y una tabla equivalente debajo.
export default function MonthlyChart({ title, data = [], unidad = ['registro', 'registros'] }) {
  const colors = useThemeColors();
  const tableId = useId();
  const rows = data.map((d) => ({
    ...d,
    etiqueta: MESES[d.mes - 1],
    etiquetaLarga: `${MESES[d.mes - 1]} ${d.anio}`,
  }));
  const total = rows.reduce((s, r) => s + r.total, 0);

  return (
    <figure className="rounded-card border border-line bg-surface p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-display text-lg font-extrabold">{title}</span>
        <span className="text-sm text-muted tabular">{formatNumber(total)} en 12 meses</span>
      </figcaption>
      <div className="mt-4 h-56" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: -20 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="etiqueta" tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} width={44} />
            <Tooltip content={<TooltipBox unidad={unidad} />} cursor={{ fill: colors.grid, opacity: 0.5 }} />
            <Bar dataKey="total" fill={colors.bar} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={!window.matchMedia('(prefers-reduced-motion: reduce)').matches} animationDuration={420} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-bold text-muted hover:text-fg">Ver como tabla</summary>
        <table id={tableId} className="mt-2 w-full text-left">
          <caption className="sr-only">{title}</caption>
          <thead className="text-muted"><tr><th scope="col" className="py-1 font-bold">Mes</th><th scope="col" className="py-1 text-right font-bold">Total</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={`${r.anio}-${r.mes}`}><td className="py-1 capitalize">{r.etiquetaLarga}</td><td className="py-1 text-right tabular">{formatNumber(r.total)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
