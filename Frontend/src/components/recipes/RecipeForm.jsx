import { useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { HiArrowDown, HiArrowUp, HiOutlinePhotograph, HiPlus, HiX } from 'react-icons/hi';
import { TbBrandTiktok, TbBrandYoutube } from 'react-icons/tb';
import { toast } from 'sonner';
import { categoriesAPI, recipesAPI } from '../../api';
import { errorMessage } from '../../api/axios';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import { Field, Select } from '../ui/Field';
import { DIFICULTADES, MAX_IMAGEN_MB, MAX_IMAGENES, UNIDADES_MEDIDA } from '../../utils/constants';
import { plataformaVideo } from '../../utils/media';

const ingVacio = () => ({ key: crypto.randomUUID(), nombre: '', cantidad: '', unidad: 'g' });
const pasoVacio = () => ({ key: crypto.randomUUID(), descripcion: '' });
const SIN_CANTIDAD = ['al_gusto'];
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

function Section({ title, hint, children }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line pt-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-xl">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

const validar = (form, fotos) => {
  const e = {};
  if (form.titulo.trim().length < 3) e.titulo = 'Escribe un título de al menos 3 caracteres.';
  if (form.descripcion.trim().length < 10) e.descripcion = 'Cuenta un poco más: al menos 10 caracteres.';
  if (!form.categoria_id) e.categoria_id = 'Elige una categoría.';
  if (!(Number(form.tiempo_preparacion) >= 1)) e.tiempo_preparacion = 'Indica los minutos (1 o más).';
  const p = Number(form.porciones);
  if (!Number.isInteger(p) || p < 1 || p > 50) e.porciones = 'Entre 1 y 50 personas.';
  const ings = form.ingredientes.filter((i) => i.nombre.trim());
  if (ings.length === 0) e.ingredientes = 'Agrega al menos un ingrediente.';
  else if (ings.some((i) => !SIN_CANTIDAD.includes(i.unidad) && !(Number(i.cantidad) > 0))) e.ingredientes = 'Cada ingrediente necesita una cantidad mayor que cero.';
  if (form.pasos.filter((p) => p.descripcion.trim()).length === 0) e.pasos = 'Agrega al menos un paso.';
  if (form.video_url.trim() && !plataformaVideo(form.video_url)) {
    e.video_url = 'Pega el enlace de un video de YouTube o de TikTok.';
  }
  if (fotos.length > MAX_IMAGENES) e.fotos = `Máximo ${MAX_IMAGENES} fotos.`;
  return e;
};

export default function RecipeForm({ initialData }) {
  const navigate = useNavigate();
  const isEditing = Boolean(initialData);
  const fileInput = useRef(null);

  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(() => ({
    titulo: initialData?.titulo || '',
    descripcion: initialData?.descripcion || '',
    tiempo_preparacion: initialData?.tiempo_preparacion || 30,
    dificultad: initialData?.dificultad || 'media',
    porciones: initialData?.porciones || 4,
    categoria_id: initialData?.categoria_id ? String(initialData.categoria_id) : '',
    video_url: initialData?.video_url || '',
    ingredientes: initialData?.ingredientes?.length
      ? initialData.ingredientes.map((i) => ({ key: crypto.randomUUID(), nombre: i.nombre, cantidad: String(i.cantidad), unidad: i.unidad }))
      : [ingVacio(), ingVacio()],
    pasos: initialData?.pasos?.length
      ? initialData.pasos.map((p) => ({ key: crypto.randomUUID(), descripcion: p.descripcion }))
      : [pasoVacio()],
  }));
  // Fotos ya guardadas (se conservan por id) y nuevas (archivos), en un solo arreglo.
  const [fotos, setFotos] = useState(() => (initialData?.imagenes || []).map((img) => ({ key: `e${img.id}`, id: img.id, url: img.url })));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => { categoriesAPI.getAll().then(({ data }) => setCategorias(data.data || [])).catch(() => {}); }, []);

  // Libera las vistas previas al desmontar.
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;
  useEffect(() => () => fotosRef.current.forEach((f) => f.file && URL.revokeObjectURL(f.url)), []);

  // Salir con cambios sin guardar pide confirmación, dentro de la app y al
  // cerrar la pestaña.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = (campo, valor) => { setForm((s) => ({ ...s, [campo]: valor })); setDirty(true); if (errors[campo]) setErrors((e) => ({ ...e, [campo]: undefined })); };
  const setIng = (key, campo, valor) => set('ingredientes', form.ingredientes.map((i) => (i.key === key ? { ...i, [campo]: valor } : i)));
  const setPaso = (key, valor) => set('pasos', form.pasos.map((p) => (p.key === key ? { ...p, descripcion: valor } : p)));
  const moverPaso = (idx, delta) => {
    const n = [...form.pasos];
    const j = idx + delta;
    if (j < 0 || j >= n.length) return;
    [n[idx], n[j]] = [n[j], n[idx]];
    set('pasos', n);
  };

  const agregarFotos = (lista) => {
    const files = Array.from(lista || []);
    const libres = MAX_IMAGENES - fotos.length;
    if (libres <= 0) { toast.error(`Ya tienes ${MAX_IMAGENES} fotos. Quita una para agregar otra.`); return; }
    const validas = files.filter((f) => TIPOS.includes(f.type) && f.size <= MAX_IMAGEN_MB * 1024 * 1024);
    if (validas.length < files.length) toast.error(`Algunas fotos no se agregaron: solo JPG, PNG o WebP de hasta ${MAX_IMAGEN_MB} MB.`);
    if (validas.length > libres) toast.error(`Solo caben ${libres} foto${libres === 1 ? '' : 's'} más.`);
    const nuevas = validas.slice(0, libres).map((file) => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) }));
    if (nuevas.length) { setFotos((f) => [...f, ...nuevas]); setDirty(true); setErrors((e) => ({ ...e, fotos: undefined })); }
  };

  const quitarFoto = (key) => {
    setFotos((f) => {
      const foto = f.find((x) => x.key === key);
      if (foto?.file) URL.revokeObjectURL(foto.url);
      return f.filter((x) => x.key !== key);
    });
    setDirty(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validar(form, fotos);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Revisa los campos marcados.');
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    setSaving(true);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append('titulo', form.titulo.trim());
      fd.append('descripcion', form.descripcion.trim());
      fd.append('tiempo_preparacion', String(form.tiempo_preparacion));
      fd.append('dificultad', form.dificultad);
      fd.append('porciones', String(form.porciones));
      fd.append('categoria_id', form.categoria_id);
      fd.append('ingredientes', JSON.stringify(form.ingredientes
        .filter((i) => i.nombre.trim())
        .map((i) => ({ nombre: i.nombre.trim(), cantidad: SIN_CANTIDAD.includes(i.unidad) ? 1 : Number(i.cantidad), unidad: i.unidad }))));
      fd.append('pasos', JSON.stringify(form.pasos
        .filter((p) => p.descripcion.trim())
        .map((p, idx) => ({ descripcion: p.descripcion.trim(), orden: idx + 1 }))));
      // Se envían siempre, vacíos incluidos: así se puede quitar un video ya guardado.
      fd.append('video_url', form.video_url.trim());
      fd.append('video_tipo', plataformaVideo(form.video_url) || '');
      if (isEditing) fd.append('imagenes_conservar', JSON.stringify(fotos.filter((f) => f.id).map((f) => f.id)));
      fotos.filter((f) => f.file).forEach((f) => fd.append('imagenes', f.file));

      const onProgress = (ev) => ev.total && setProgress(ev.loaded / ev.total);
      const { data } = isEditing
        ? await recipesAPI.update(initialData.id, fd, onProgress)
        : await recipesAPI.create(fd, onProgress);

      setDirty(false);
      toast.success(isEditing ? 'Cambios guardados' : 'Tu receta ya está publicada');
      // Espera a que se desactive el bloqueo antes de navegar.
      setTimeout(() => navigate(`/recipes/${data.data?.slug || initialData?.slug}`, { replace: isEditing }), 0);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos guardar la receta.'));
      setSaving(false);
    }
  };

  const tieneNuevas = useMemo(() => fotos.some((f) => f.file), [fotos]);
  const plataforma = plataformaVideo(form.video_url);

  return (
    <form onSubmit={submit} noValidate className="space-y-10">
      <Section title="Lo básico" hint="Lo primero que verá quien encuentre tu receta.">
        <Field label="Título" error={errors.titulo}>
          <input type="text" value={form.titulo} onChange={(e) => set('titulo', e.target.value)} className="field" maxLength={200} placeholder="Ej.: Arepas de queso" autoComplete="off" />
        </Field>
        <Field label="Descripción" error={errors.descripcion} hint="¿De dónde viene, cuándo la preparas, qué la hace especial?">
          <textarea value={form.descripcion} onChange={(e) => set('descripcion', e.target.value)} className="field min-h-28 [field-sizing:content]" rows={3} maxLength={2000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Tiempo (minutos)" error={errors.tiempo_preparacion}>
            <input type="number" inputMode="numeric" min={1} max={10080} value={form.tiempo_preparacion} onChange={(e) => set('tiempo_preparacion', e.target.value)} className="field tabular" />
          </Field>
          <Field label="Porciones" error={errors.porciones} hint="¿Para cuántas personas?">
            <input type="number" inputMode="numeric" min={1} max={50} step={1} value={form.porciones} onChange={(e) => set('porciones', e.target.value)} className="field tabular" />
          </Field>
          <Field label="Dificultad">
            <Select value={form.dificultad} onChange={(e) => set('dificultad', e.target.value)}>
              {DIFICULTADES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </Select>
          </Field>
          <Field label="Categoría" error={errors.categoria_id}>
            <Select value={form.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}>
              <option value="">Elige una</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Select>
          </Field>
        </div>
      </Section>

      <Section title="Fotos" hint={`Hasta ${MAX_IMAGENES}, de ${MAX_IMAGEN_MB} MB cada una. La primera es la portada.`}>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); agregarFotos(e.dataTransfer.files); }}
          className={`grid grid-cols-2 gap-3 outline-offset-4 sm:grid-cols-3 lg:grid-cols-5 ${dragOver ? 'outline-dashed outline-2 outline-primary' : ''}`}
        >
          {fotos.map((f, i) => (
            <figure key={f.key} className="group relative aspect-square overflow-hidden rounded-card bg-paper-2">
              <img src={f.url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 && <figcaption className="absolute bottom-2 left-2 rounded-full bg-surface/95 px-2.5 py-0.5 text-xs font-bold">Portada</figcaption>}
              <button type="button" onClick={() => quitarFoto(f.key)} aria-label={`Quitar foto ${i + 1}`} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-surface/95 text-fg transition-colors duration-short hover:bg-danger hover:text-danger-ink">
                <HiX className="h-4 w-4" aria-hidden="true" />
              </button>
            </figure>
          ))}
          {fotos.length < MAX_IMAGENES && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-field/60 text-muted transition-colors duration-short hover:border-primary hover:text-primary-text"
            >
              <HiOutlinePhotograph className="h-8 w-8" aria-hidden="true" />
              <span className="px-2 text-center text-sm font-bold">Agregar fotos</span>
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" tabIndex={-1} onChange={(e) => { agregarFotos(e.target.files); e.target.value = ''; }} />
        {errors.fotos && <p className="error-text" role="alert">{errors.fotos}</p>}
        <p className="text-sm text-muted">También puedes arrastrarlas aquí.</p>
      </Section>

      <Section title="Ingredientes" hint="Uno por fila, con su cantidad.">
        <ul className="space-y-3">
          {form.ingredientes.map((ing, idx) => (
            <li key={ing.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_10rem_auto]">
              <input
                type="text"
                value={ing.nombre}
                onChange={(e) => setIng(ing.key, 'nombre', e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); set('ingredientes', [...form.ingredientes, ingVacio()]); } }}
                className="field col-span-1"
                placeholder={idx === 0 ? 'Ej.: Harina de maíz' : 'Ingrediente'}
                aria-label={`Ingrediente ${idx + 1}`}
                maxLength={200}
              />
              <button
                type="button"
                onClick={() => form.ingredientes.length > 1 && set('ingredientes', form.ingredientes.filter((i) => i.key !== ing.key))}
                disabled={form.ingredientes.length === 1}
                aria-label={`Quitar ingrediente ${idx + 1}`}
                className="grid h-11 w-11 place-items-center rounded-control text-muted transition-colors duration-short hover:bg-danger-soft hover:text-danger disabled:opacity-30 sm:order-last"
              >
                <HiX className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-2 sm:col-start-2 sm:row-start-1 sm:grid-cols-[6rem_10rem]">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={SIN_CANTIDAD.includes(ing.unidad) ? '' : ing.cantidad}
                  disabled={SIN_CANTIDAD.includes(ing.unidad)}
                  onChange={(e) => setIng(ing.key, 'cantidad', e.target.value)}
                  className="field tabular disabled:opacity-50"
                  placeholder="Cant."
                  aria-label={`Cantidad del ingrediente ${idx + 1}`}
                />
                <Select value={ing.unidad} onChange={(e) => setIng(ing.key, 'unidad', e.target.value)} aria-label={`Unidad del ingrediente ${idx + 1}`}>
                  {UNIDADES_MEDIDA.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </Select>
              </div>
            </li>
          ))}
        </ul>
        {errors.ingredientes && <p className="error-text" role="alert">{errors.ingredientes}</p>}
        <Button variant="soft" size="sm" onClick={() => set('ingredientes', [...form.ingredientes, ingVacio()])}>
          <HiPlus className="h-4 w-4" aria-hidden="true" />Agregar ingrediente
        </Button>
      </Section>

      <Section title="Preparación" hint="Un paso por bloque, en el orden en que se cocina.">
        <ol className="space-y-3">
          {form.pasos.map((p, idx) => (
            <li key={p.key} className="flex gap-3">
              <span className="mt-1.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary font-display font-extrabold text-primary-ink">{idx + 1}</span>
              <textarea
                value={p.descripcion}
                onChange={(e) => setPaso(p.key, e.target.value)}
                className="field min-h-[4.5rem] flex-1 [field-sizing:content]"
                rows={2}
                placeholder={idx === 0 ? 'Ej.: Mezcla la harina con agua tibia y sal hasta formar una masa suave.' : `Paso ${idx + 1}`}
                aria-label={`Paso ${idx + 1}`}
                maxLength={2000}
              />
              <div className="flex flex-col">
                <button type="button" onClick={() => moverPaso(idx, -1)} disabled={idx === 0} aria-label={`Subir paso ${idx + 1}`} className="grid h-9 w-9 place-items-center rounded-control text-muted hover:bg-paper-2 hover:text-fg disabled:opacity-30">
                  <HiArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => moverPaso(idx, 1)} disabled={idx === form.pasos.length - 1} aria-label={`Bajar paso ${idx + 1}`} className="grid h-9 w-9 place-items-center rounded-control text-muted hover:bg-paper-2 hover:text-fg disabled:opacity-30">
                  <HiArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => form.pasos.length > 1 && set('pasos', form.pasos.filter((x) => x.key !== p.key))} disabled={form.pasos.length === 1} aria-label={`Quitar paso ${idx + 1}`} className="grid h-9 w-9 place-items-center rounded-control text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-30">
                  <HiX className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        {errors.pasos && <p className="error-text" role="alert">{errors.pasos}</p>}
        <Button variant="soft" size="sm" onClick={() => set('pasos', [...form.pasos, pasoVacio()])}>
          <HiPlus className="h-4 w-4" aria-hidden="true" />Agregar paso
        </Button>
      </Section>

      <Section title="Video" hint="Opcional. Pega el enlace de tu video en YouTube o TikTok: se verá dentro de la receta sin subir el archivo.">
        <div className="space-y-2">
          <Field label="Enlace del video" error={errors.video_url}>
            <input
              type="url"
              inputMode="url"
              value={form.video_url}
              onChange={(e) => set('video_url', e.target.value)}
              className="field"
              placeholder="https://www.tiktok.com/@tu_usuario/video/… o https://youtu.be/…"
              autoComplete="off"
            />
          </Field>
          {/* Confirma la plataforma mientras se escribe: no hay que elegirla. */}
          <p className="min-h-6 text-sm" aria-live="polite">
            {plataforma === 'tiktok' && <span className="inline-flex items-center gap-1.5 font-bold text-success"><TbBrandTiktok className="h-5 w-5" aria-hidden="true" />Video de TikTok</span>}
            {plataforma === 'youtube' && <span className="inline-flex items-center gap-1.5 font-bold text-success"><TbBrandYoutube className="h-5 w-5" aria-hidden="true" />Video de YouTube</span>}
            {!plataforma && !form.video_url.trim() && <span className="text-muted">En TikTok o YouTube, toca Compartir y luego Copiar enlace.</span>}
            {!plataforma && form.video_url.trim() && !errors.video_url && <span className="text-muted">Ese enlace no es de YouTube ni de TikTok.</span>}
          </p>
        </div>
      </Section>

      <div className="sticky bottom-20 z-raised -mx-4 flex items-center justify-end gap-3 border-t border-line bg-paper px-4 py-4 md:bottom-0">
        {saving && tieneNuevas && (
          <div className="mr-auto flex min-w-0 flex-1 items-center gap-3" role="status">
            <span className="h-2 max-w-48 flex-1 overflow-hidden rounded-full bg-paper-3">
              <span className="block h-full origin-left rounded-full bg-primary transition-transform duration-short" style={{ transform: `scaleX(${progress})` }} />
            </span>
            <span className="text-sm text-muted tabular">{progress < 1 ? `Subiendo fotos ${Math.round(progress * 100)} %` : 'Guardando…'}</span>
          </div>
        )}
        <Button variant="ghost" onClick={() => navigate(-1)} disabled={saving}>Cancelar</Button>
        <Button type="submit" loading={saving} size="lg">{isEditing ? 'Guardar cambios' : 'Publicar receta'}</Button>
      </div>

      <ConfirmModal
        isOpen={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
        title="¿Salir sin guardar?"
        message="Los cambios de esta receta se perderán."
        confirmText="Salir sin guardar"
        cancelText="Seguir editando"
      />
    </form>
  );
}
