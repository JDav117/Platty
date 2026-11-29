import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineBell } from 'react-icons/hi';
import { notificationsAPI } from '../../api';
import Avatar from '../ui/Avatar';
import Spinner from '../ui/Spinner';
import { formatDateRelative, fullName } from '../../utils/formatters';

const CADA = 60_000;

// Qué pasó, dicho como lo diría una persona.
const texto = (n) => {
  const quien = <strong>{n.actor ? fullName(n.actor) : 'Alguien'}</strong>;
  const receta = n.receta ? <strong>{n.receta.titulo}</strong> : 'una receta';
  switch (n.tipo) {
    case 'comentario': return <>{quien} comentó {receta}</>;
    case 'respuesta': return <>{quien} respondió tu comentario en {receta}</>;
    case 'calificacion': return <>{quien} le dio {n.puntaje} {n.puntaje === 1 ? 'estrella' : 'estrellas'} a {receta}</>;
    case 'favorito': return <>{quien} guardó {receta}</>;
    case 'seguidor': return <>{quien} empezó a seguirte</>;
    default: return <>{quien} interactuó contigo</>;
  }
};

const destino = (n) => {
  if (n.tipo === 'seguidor') return `/perfil/${n.actor_id}`;
  if (!n.receta) return '/explorar';
  return `/recipes/${n.receta.slug}${n.tipo === 'comentario' || n.tipo === 'respuesta' ? '#comentarios' : ''}`;
};

export default function NotificationBell() {
  const ref = useRef(null);
  const [noLeidas, setNoLeidas] = useState(0);
  const [lista, setLista] = useState(null);
  const [cargando, setCargando] = useState(false);

  const contar = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    notificationsAPI.unread().then(({ data }) => setNoLeidas(data.total)).catch(() => {});
  }, []);

  // El número se consulta al entrar, cada minuto con la pestaña visible y al
  // volver a ella; no hace falta tiempo real para avisos así.
  useEffect(() => {
    contar();
    const t = setInterval(contar, CADA);
    document.addEventListener('visibilitychange', contar);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', contar); };
  }, [contar]);

  const cargar = () => {
    setCargando(true);
    notificationsAPI.getAll(20)
      .then(({ data }) => { setLista(data.data); setNoLeidas(data.no_leidas); })
      .catch(() => setLista((l) => l || []))
      .finally(() => setCargando(false));
  };

  // Al abrir el panel se trae la lista actualizada.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onToggle = (e) => { if (e.newState === 'open') cargar(); };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  const marcar = async (ids) => {
    setLista((l) => l?.map((n) => (!ids || ids.includes(n.id) ? { ...n, leida: true } : n)));
    try {
      const { data } = await notificationsAPI.markRead(ids);
      setNoLeidas(data.no_leidas);
    } catch { /* se reintenta al volver a abrir */ }
  };

  const abrir = (n) => {
    if (!n.leida) marcar([n.id]);
    ref.current?.hidePopover?.();
  };

  const etiqueta = noLeidas ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones';

  return (
    <>
      <button
        type="button"
        popoverTarget="notif-menu"
        className="relative grid h-11 w-11 place-items-center rounded-full text-fg transition-colors duration-short hover:bg-paper-2"
        aria-label={etiqueta}
      >
        <HiOutlineBell className="h-6 w-6" aria-hidden="true" />
        {noLeidas > 0 && (
          <span key={noLeidas} aria-hidden="true" className="pop absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-ink tabular">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>
      <div
        ref={ref}
        id="notif-menu"
        popover="auto"
        className="user-menu m-0 w-[min(24rem,calc(100vw-2rem))] rounded-card border border-line bg-surface p-2 text-fg shadow-lift"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-3 pb-3 pt-2">
          <p className="font-display text-lg font-extrabold">Notificaciones</p>
          {noLeidas > 0 && (
            <button type="button" onClick={() => marcar()} className="link text-sm font-bold">Marcar todo como leído</button>
          )}
        </div>
        <div className="max-h-[min(28rem,70vh)] overflow-y-auto pt-1">
          {lista === null || (cargando && !lista.length) ? (
            <div className="grid place-items-center py-10"><Spinner label="Cargando notificaciones" /></div>
          ) : lista.length === 0 ? (
            <p className="px-3 py-8 text-center text-muted">
              Aquí verás cuando alguien comente, califique o guarde tus recetas, o empiece a seguirte.
            </p>
          ) : (
            <ul>
              {lista.map((n) => (
                <li key={n.id}>
                  <Link
                    to={destino(n)}
                    onClick={() => abrir(n)}
                    className={`flex gap-3 rounded-control px-3 py-3 transition-colors duration-short hover:bg-paper-2 ${n.leida ? '' : 'bg-primary-soft/60'}`}
                  >
                    <Avatar {...(n.actor || {})} size="sm" alt="" />
                    <span className="min-w-0 text-sm">
                      <span className="block leading-snug">{texto(n)}</span>
                      <span className="mt-0.5 block text-muted">
                        {formatDateRelative(n.created_at)}
                        {!n.leida && <span className="sr-only">, sin leer</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
