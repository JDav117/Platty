import { useId, useState } from 'react';
import Button from '../ui/Button';

const MAX = 2000;

// Textarea que crece con el contenido (field-sizing donde existe, filas
// mínimas donde no) y se envía con Ctrl/⌘ + Enter.
export default function CommentForm({ onSubmit, placeholder = 'Escribe un comentario', label = 'Comentario', submitLabel = 'Publicar', autoFocus = false, onCancel, initial = '' }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const id = useId();

  const send = async () => {
    const texto = v.trim();
    if (!texto || busy) return;
    setBusy(true);
    try {
      const ok = await onSubmit(texto);
      if (ok !== false) setV('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="space-y-2">
      <label htmlFor={id} className="sr-only">{label}</label>
      <textarea
        id={id}
        value={v}
        onChange={(e) => setV(e.target.value.slice(0, MAX))}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
        placeholder={placeholder}
        rows={2}
        autoFocus={autoFocus}
        className="field min-h-[3.25rem] resize-none [field-sizing:content]"
      />
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs tabular ${v.length > MAX - 100 ? 'text-danger' : 'text-muted'}`}>{v.length > MAX - 300 ? `${v.length}/${MAX}` : ''}</span>
        <div className="flex gap-2">
          {onCancel && <Button variant="ghost" size="sm" onClick={onCancel}>Cancelar</Button>}
          <Button type="submit" size="sm" loading={busy} disabled={!v.trim()}>{submitLabel}</Button>
        </div>
      </div>
    </form>
  );
}
