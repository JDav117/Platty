import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminAPI } from '../api';
import { errorMessage } from '../api/axios';
import AdminLayout, { DataTable } from '../components/admin/AdminLayout';
import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import Modal from '../components/ui/Modal';
import { Field } from '../components/ui/Field';
import { TableSkeleton } from '../components/ui/Skeleton';
import { formatNumber } from '../utils/formatters';

const VACIA = { nombre: '', descripcion: '' };

export default function AdminCategories() {
  const [cats, setCats] = useState(null);
  const [editor, setEditor] = useState(null); // { id?, nombre, descripcion }
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);

  const load = () => adminAPI.getCategories().then(({ data }) => setCats(data.data)).catch((err) => { setCats([]); toast.error(errorMessage(err)); });
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editor.nombre.trim().length < 3) { setError('El nombre necesita al menos 3 caracteres.'); return; }
    setSaving(true);
    try {
      const body = { nombre: editor.nombre.trim(), descripcion: editor.descripcion.trim() };
      if (editor.id) await adminAPI.updateCategory(editor.id, body); else await adminAPI.createCategory(body);
      toast.success(editor.id ? 'Categoría actualizada' : 'Categoría creada');
      setEditor(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const borrar = async () => {
    setSaving(true);
    try { await adminAPI.deleteCategory(del.id); toast.success('Categoría eliminada'); setDel(null); load(); } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <AdminLayout
      title="Categorías"
      description={cats ? `${cats.length} categorías` : undefined}
      actions={<Button onClick={() => { setError(''); setEditor({ ...VACIA }); }}>Nueva categoría</Button>}
    >
      {!cats ? <TableSkeleton cols={4} /> : cats.length === 0 ? (
        <p className="well p-6 text-muted">No hay categorías. Crea la primera para que la gente pueda clasificar sus recetas.</p>
      ) : (
        <DataTable head={['Nombre', 'Descripción', 'Recetas', '']} caption="Categorías">
          {cats.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3 font-bold">{c.nombre}<p className="font-medium text-muted">/{c.slug}</p></td>
              <td className="max-w-xs px-4 py-3 text-muted">{c.descripcion || 'Sin descripción'}</td>
              <td className="px-4 py-3 tabular">{formatNumber(c.total_recetas)}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => { setError(''); setEditor({ id: c.id, nombre: c.nombre, descripcion: c.descripcion || '' }); }}>Editar</Button>
                  <Button size="sm" variant="danger-ghost" onClick={() => setDel(c)}>Eliminar</Button>
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      )}

      <Modal isOpen={Boolean(editor)} onClose={() => setEditor(null)} title={editor?.id ? 'Editar categoría' : 'Nueva categoría'} size="sm">
        {editor && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nombre" error={error}>
              <input value={editor.nombre} onChange={(e) => { setEditor({ ...editor, nombre: e.target.value }); setError(''); }} className="field" maxLength={100} data-autofocus="" />
            </Field>
            <Field label="Descripción" optional>
              <textarea value={editor.descripcion} onChange={(e) => setEditor({ ...editor, descripcion: e.target.value })} className="field" rows={3} maxLength={500} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditor(null)}>Cancelar</Button>
              <Button type="submit" loading={saving}>{editor.id ? 'Guardar' : 'Crear'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(del)}
        onClose={() => setDel(null)}
        onConfirm={borrar}
        loading={saving}
        title={`¿Eliminar “${del?.nombre}”?`}
        message={del?.total_recetas ? `Sus ${formatNumber(del.total_recetas)} recetas quedarán sin categoría.` : 'No tiene recetas asociadas.'}
        confirmText="Eliminar"
      />
    </AdminLayout>
  );
}
