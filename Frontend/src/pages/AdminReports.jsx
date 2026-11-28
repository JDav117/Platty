import { useEffect, useState } from 'react';
import { HiOutlineDocumentDownload, HiOutlineTable } from 'react-icons/hi';
import { toast } from 'sonner';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import AdminLayout from '../components/admin/AdminLayout';
import Button from '../components/ui/Button';
import { Field, Select } from '../components/ui/Field';
import { Skeleton } from '../components/ui/Skeleton';
import { formatNumber } from '../utils/formatters';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// Descarga sin dependencias: un enlace temporal a un Blob.
const descargar = (blob, nombre) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function AdminReports() {
  const hoy = new Date();
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState({ pdf: false, xlsx: false });
  const anios = Array.from({ length: hoy.getFullYear() - 2023 }, (_, i) => hoy.getFullYear() - i);

  // Vista previa del mes elegido antes de descargar.
  useEffect(() => {
    let vivo = true;
    setPreview(null);
    adminAPI.getReport(mes, anio, 'json').then(({ data }) => vivo && setPreview(data.data)).catch(() => vivo && setPreview(false));
    return () => { vivo = false; };
  }, [mes, anio]);

  const download = async (fmt) => {
    setLoading((p) => ({ ...p, [fmt]: true }));
    try {
      const r = await adminAPI.getReport(mes, anio, fmt);
      descargar(r.data, `reporte-platty-${anio}-${String(mes).padStart(2, '0')}.${fmt}`);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos generar el reporte.'));
    } finally {
      setLoading((p) => ({ ...p, [fmt]: false }));
    }
  };

  const filas = preview ? [
    { label: 'Usuarios nuevos', nuevos: preview.usuarios.nuevos, total: preview.usuarios.total },
    { label: 'Recetas nuevas', nuevos: preview.recetas.nuevas, total: preview.recetas.total },
    { label: 'Comentarios nuevos', nuevos: preview.comentarios.nuevos, total: preview.comentarios.total },
  ] : [];

  return (
    <AdminLayout title="Reportes" description="Resumen mensual en PDF o Excel.">
      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Field label="Mes">
            <Select value={mes} onChange={(e) => setMes(Number(e.target.value))}>
              {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </Select>
          </Field>
          <Field label="Año">
            <Select value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
              {anios.map((a) => <option key={a} value={a}>{a}</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button onClick={() => download('pdf')} loading={loading.pdf}><HiOutlineDocumentDownload className="h-5 w-5" aria-hidden="true" />PDF</Button>
            <Button variant="secondary" onClick={() => download('xlsx')} loading={loading.xlsx}><HiOutlineTable className="h-5 w-5" aria-hidden="true" />Excel</Button>
          </div>
        </div>

        <section aria-labelledby="vista" className="rounded-card border border-line bg-surface p-5">
          <h2 id="vista" className="text-lg">{MESES[mes - 1]} de {anio}</h2>
          {preview === null && <Skeleton className="mt-4 h-32" />}
          {preview === false && <p className="mt-3 text-muted">No pudimos cargar la vista previa.</p>}
          {preview && (
            <dl className="mt-4 divide-y divide-line">
              {filas.map((f) => (
                <div key={f.label} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-bold">{f.label}</dt>
                  <dd className="text-right">
                    <span className="font-display text-2xl font-extrabold tabular">{formatNumber(f.nuevos)}</span>
                    <span className="ml-2 text-sm text-muted tabular">de {formatNumber(f.total)} en total</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
