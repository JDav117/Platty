import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiCheck, HiOutlineShare, HiOutlineShoppingCart, HiOutlineTrash, HiPlus, HiX } from 'react-icons/hi';
import { toast } from 'sonner';
import { shoppingAPI } from '../api';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { agruparLista, cantidadDe, recetasEnLista, textoDeLista } from '../utils/shopping';

const deRecetas = (recetas) => {
  const t = recetas.map((r) => r.titulo);
  if (t.length <= 1) return t[0] ? `de ${t[0]}` : '';
  return `de ${t.slice(0, -1).join(', ')} y ${t[t.length - 1]}`;
};

// Una línea de la lista: tocarla la tacha (y la vuelve a destachar).
function Linea({ grupo, onToggle, onQuitar }) {
  const origen = grupo.manual ? 'agregado a mano' : deRecetas(grupo.recetas);
  return (
    <li className="flex items-center gap-2">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-card px-2 py-3 transition-colors duration-short hover:bg-paper-2">
        <input
          type="checkbox"
          checked={grupo.comprado}
          onChange={() => onToggle(grupo)}
          className="pop-check form-checkbox mt-1 h-6 w-6 shrink-0 rounded-md border-2 border-field text-primary-text focus:ring-0 focus:ring-offset-0"
        />
        <span className={`min-w-0 transition-opacity duration-short ${grupo.comprado ? 'opacity-50' : ''}`}>
          <span className={`block text-lg ${grupo.comprado ? 'line-through' : ''}`}>
            {cantidadDe(grupo) && <span className="font-display font-extrabold tabular text-primary-text">{cantidadDe(grupo)} </span>}
            {grupo.nombre}
            {grupo.unidad === 'al_gusto' && <span className="text-muted">, al gusto</span>}
          </span>
          {origen && <span className="block text-sm text-muted">{origen}</span>}
        </span>
      </label>
      {grupo.manual && (
        <button type="button" onClick={() => onQuitar(grupo)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-colors duration-short hover:bg-paper-2 hover:text-danger" aria-label={`Quitar ${grupo.nombre}`}>
          <HiX className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

export default function ShoppingListPage() {
  useDocumentTitle('Mi lista de compras');
  const [filas, setFilas] = useState([]);
  const [status, setStatus] = useState('loading');
  const [nuevo, setNuevo] = useState('');
  const [agregando, setAgregando] = useState(false);
  const [confirmVaciar, setConfirmVaciar] = useState(false);
  const [vaciando, setVaciando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const cargar = () => {
    setStatus('loading');
    shoppingAPI.getAll()
      .then(({ data }) => { setFilas(data.data || []); setStatus('ready'); })
      .catch(() => setStatus('error'));
  };
  useEffect(cargar, []);

  const { pendientes, comprados } = useMemo(() => agruparLista(filas), [filas]);
  const recetas = useMemo(() => recetasEnLista(filas), [filas]);

  // Tachar responde al instante; si el servidor falla, se deshace.
  const toggle = async (grupo) => {
    const comprado = !grupo.comprado;
    const antes = filas;
    setFilas((fs) => fs.map((f) => (grupo.ids.includes(f.id) ? { ...f, comprado } : f)));
    try {
      const { data } = await shoppingAPI.setComprado(grupo.ids, comprado);
      setFilas(data.data);
    } catch (err) {
      setFilas(antes);
      toast.error(errorMessage(err, 'No pudimos actualizar tu lista.'));
    }
  };

  const ejecutar = async (accion, mensajeError) => {
    try {
      const { data } = await accion();
      setFilas(data.data);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, mensajeError));
      return false;
    }
  };

  const agregar = async (e) => {
    e.preventDefault();
    const nombre = nuevo.trim();
    if (!nombre) return;
    setAgregando(true);
    if (await ejecutar(() => shoppingAPI.addItem({ nombre }), 'No pudimos agregarlo.')) setNuevo('');
    setAgregando(false);
  };

  const quitarManual = (grupo) => ejecutar(async () => {
    let r;
    for (const id of grupo.ids) r = await shoppingAPI.removeItem(id); // eslint-disable-line no-await-in-loop
    return r;
  }, 'No pudimos quitarlo.');

  const quitarReceta = (receta) => ejecutar(() => shoppingAPI.removeReceta(receta.id), 'No pudimos quitar la receta.');
  const quitarComprados = () => ejecutar(() => shoppingAPI.clear(true), 'No pudimos quitar lo comprado.');

  const vaciar = async () => {
    setVaciando(true);
    if (await ejecutar(() => shoppingAPI.clear(false), 'No pudimos vaciar la lista.')) setConfirmVaciar(false);
    setVaciando(false);
  };

  // En el teléfono abre WhatsApp y demás; en escritorio copia el texto.
  const compartir = async () => {
    const texto = textoDeLista(pendientes);
    if (navigator.share) {
      try { await navigator.share({ title: 'Lista de compras', text: texto }); } catch { /* cancelado */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch { toast.error('No pudimos copiar la lista.'); }
  };

  const total = pendientes.length + comprados.length;

  return (
    <div className="container-page max-w-3xl py-8 md:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl">Mi lista de compras</h1>
          <p className="mt-2 text-muted" aria-live="polite">
            {status === 'ready' && total > 0 && (pendientes.length === 0
              ? 'Ya tienes todo. ¡A cocinar!'
              : `${pendientes.length === 1 ? 'Falta 1 cosa' : `Faltan ${pendientes.length} cosas`} por comprar`)}
          </p>
        </div>
        {status === 'ready' && pendientes.length > 0 && (
          <Button variant="secondary" onClick={compartir} aria-live="polite">
            {copiado ? <HiCheck className="h-5 w-5" aria-hidden="true" /> : <HiOutlineShare className="h-5 w-5" aria-hidden="true" />}
            {copiado ? 'Lista copiada' : 'Compartir lista'}
          </Button>
        )}
      </header>

      {status === 'loading' && (
        <div role="status" className="mt-8 space-y-3">
          <span className="sr-only">Cargando tu lista</span>
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 rounded-card" />)}
        </div>
      )}

      {status === 'error' && (
        <EmptyState
          className="mt-8"
          title="No pudimos cargar tu lista"
          message="Revisa tu conexión e inténtalo de nuevo."
          action={<Button onClick={cargar}>Intentar de nuevo</Button>}
        />
      )}

      {status === 'ready' && (
        <>
          <form onSubmit={agregar} className="mt-8 flex gap-2">
            <label htmlFor="nuevo-item" className="sr-only">Agregar algo a la lista</label>
            <input
              id="nuevo-item"
              value={nuevo}
              onChange={(e) => setNuevo(e.target.value)}
              maxLength={200}
              placeholder="Agregar algo más: pan, bolsas…"
              className="field min-w-0 flex-1"
              autoComplete="off"
            />
            <Button type="submit" loading={agregando} disabled={!nuevo.trim()}>
              <HiPlus className="h-5 w-5" aria-hidden="true" />Agregar
            </Button>
          </form>

          {total === 0 ? (
            <EmptyState
              className="mt-8"
              icon={HiOutlineShoppingCart}
              title="Tu lista está vacía"
              message="Abre una receta, elige para cuántas personas y toca “Agregar a mi lista”. Los ingredientes repetidos se suman solos."
              action={<Button as={Link} to="/explorar">Explorar recetas</Button>}
            />
          ) : (
            <>
              {recetas.length > 0 && (
                <section aria-labelledby="recetas-lista" className="mt-8">
                  <h2 id="recetas-lista" className="text-lg">Para estas recetas</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {recetas.map((r) => (
                      <li key={r.id} className="flex items-center gap-1 rounded-full bg-paper-2 py-1 pl-4 pr-1">
                        <Link to={`/recipes/${r.slug}`} className="font-bold hover:text-primary-text">{r.titulo}</Link>
                        <span className="text-sm text-muted">{r.porciones === 1 ? '1 persona' : `${r.porciones} personas`}</span>
                        <button type="button" onClick={() => quitarReceta(r)} className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors duration-short hover:bg-surface hover:text-danger" aria-label={`Quitar ${r.titulo} de la lista`}>
                          <HiX className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {pendientes.length > 0 && (
                <section aria-labelledby="por-comprar" className="mt-8">
                  <h2 id="por-comprar" className="sr-only">Por comprar</h2>
                  <ul className="divide-y divide-line">
                    {pendientes.map((g) => <Linea key={g.key} grupo={g} onToggle={toggle} onQuitar={quitarManual} />)}
                  </ul>
                </section>
              )}

              {comprados.length > 0 && (
                <section aria-labelledby="en-carrito" className="mt-10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="en-carrito" className="text-lg">Ya en el carrito ({comprados.length})</h2>
                    <Button variant="ghost" size="sm" onClick={quitarComprados}>Quitar lo comprado</Button>
                  </div>
                  <ul className="mt-2 divide-y divide-line">
                    {comprados.map((g) => <Linea key={g.key} grupo={g} onToggle={toggle} onQuitar={quitarManual} />)}
                  </ul>
                </section>
              )}

              <div className="mt-12 border-t border-line pt-6">
                <Button variant="danger-ghost" onClick={() => setConfirmVaciar(true)}>
                  <HiOutlineTrash className="h-5 w-5" aria-hidden="true" />Vaciar la lista
                </Button>
              </div>
            </>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={confirmVaciar}
        onClose={() => setConfirmVaciar(false)}
        onConfirm={vaciar}
        loading={vaciando}
        title="¿Vaciar tu lista de compras?"
        message="Se quitan todas las cosas, compradas o no. Las recetas siguen guardadas donde estaban."
        confirmText="Vaciar lista"
      />
    </div>
  );
}
