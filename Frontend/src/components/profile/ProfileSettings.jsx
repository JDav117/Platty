import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/authStore';
import { usersAPI } from '../../api';
import { errorMessage } from '../../api/axios';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import Modal from '../ui/Modal';
import { Field, PasswordInput, PasswordMeter } from '../ui/Field';

function Block({ title, children, tone }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <h2 className={`text-xl ${tone === 'danger' ? 'text-danger' : ''}`}>{title}</h2>
      <div className="min-w-0 max-w-xl">{children}</div>
    </section>
  );
}

export default function ProfileSettings({ tienePassword = true }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setTokens = useAuthStore((s) => s.setTokens);
  const updateUser = useAuthStore((s) => s.updateUser);
  const navigate = useNavigate();

  const [pw, setPw] = useState({ actual: '', nueva: '' });
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [delPw, setDelPw] = useState('');
  const [delText, setDelText] = useState('');

  const valida = pw.nueva.length >= 8 && /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(pw.nueva) && /\d/.test(pw.nueva);

  const changePw = async (e) => {
    e.preventDefault();
    if (!valida) { setPwError('La nueva contraseña necesita 8 caracteres o más, con letras y números.'); return; }
    setSavingPw(true);
    setPwError('');
    try {
      // El backend cierra las demás sesiones y devuelve tokens nuevos para
      // esta; sin guardarlos, la sesión actual quedaría invalidada.
      const { data } = await usersAPI.changePassword({ contraseñaActual: pw.actual, nuevaContraseña: pw.nueva });
      if (data.token) setTokens(data.token, data.refreshToken);
      updateUser({ tiene_contraseña: true });
      toast.success(tienePassword ? 'Contraseña actualizada. Cerramos tus otras sesiones.' : 'Listo, ya puedes entrar también con tu correo y contraseña.');
      setPw({ actual: '', nueva: '' });
    } catch (err) {
      setPwError(errorMessage(err, 'No pudimos cambiar la contraseña.'));
    } finally {
      setSavingPw(false);
    }
  };

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const closeSessions = () => run(async () => {
    const { data } = await usersAPI.closeSessions();
    if (data.token) setTokens(data.token, data.refreshToken);
    toast.success('Cerramos tu sesión en los demás dispositivos.');
    setModal(null);
  });

  const deactivate = () => run(async () => {
    await usersAPI.deactivateAccount();
    logout();
    navigate('/');
    toast.success('Tu cuenta quedó desactivada.');
  });

  const deleteAccount = () => run(async () => {
    await usersAPI.deleteAccount(delPw);
    logout();
    navigate('/');
    toast.success('Eliminamos tu cuenta y tus datos.');
  });

  return (
    <div>
      <Block title={tienePassword ? 'Contraseña' : 'Crea una contraseña'}>
        {!tienePassword && <p className="mb-4 text-muted">Entraste con Google. Si creas una contraseña, también podrás entrar con {user?.email}.</p>}
        <form onSubmit={changePw} className="space-y-4">
          {/* Campo de usuario oculto: ayuda al gestor de contraseñas a guardar el par correcto. */}
          <input type="email" autoComplete="username" value={user?.email || ''} readOnly hidden />
          {tienePassword && (
            <Field label="Contraseña actual">
              <PasswordInput value={pw.actual} onChange={(e) => setPw({ ...pw, actual: e.target.value })} autoComplete="current-password" required />
            </Field>
          )}
          <Field label="Nueva contraseña" error={pwError}>
            <PasswordInput value={pw.nueva} onChange={(e) => { setPw({ ...pw, nueva: e.target.value }); setPwError(''); }} autoComplete="new-password" required />
          </Field>
          {pw.nueva && <PasswordMeter value={pw.nueva} />}
          <Button type="submit" loading={savingPw} disabled={!pw.nueva || (tienePassword && !pw.actual)}>
            {tienePassword ? 'Cambiar contraseña' : 'Crear contraseña'}
          </Button>
        </form>
      </Block>

      <Block title="Sesiones">
        <p className="mb-4 text-muted">¿Iniciaste sesión en un equipo ajeno? Ciérrala desde aquí sin salir de este dispositivo.</p>
        <Button variant="secondary" onClick={() => setModal('sessions')}>Cerrar otras sesiones</Button>
      </Block>

      <Block title="Zona de cuidado" tone="danger">
        <div className="space-y-6">
          <div>
            <h3 className="text-lg">Desactivar cuenta</h3>
            <p className="mt-1 text-muted">Tu perfil y tus recetas dejan de mostrarse. Un administrador puede reactivarla.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => setModal('deactivate')}>Desactivar cuenta</Button>
          </div>
          <div>
            <h3 className="text-lg">Eliminar cuenta</h3>
            <p className="mt-1 text-muted">Borra para siempre tus recetas, fotos, comentarios y favoritos.</p>
            <Button variant="danger" size="sm" className="mt-3" onClick={() => setModal('delete')}>Eliminar cuenta</Button>
          </div>
        </div>
      </Block>

      <ConfirmModal
        isOpen={modal === 'sessions'}
        onClose={() => setModal(null)}
        onConfirm={closeSessions}
        loading={busy}
        variant="primary"
        title="¿Cerrar las otras sesiones?"
        message="Se cerrará tu sesión en todos los demás dispositivos. Esta se mantiene abierta."
        confirmText="Cerrar sesiones"
      />
      <ConfirmModal
        isOpen={modal === 'deactivate'}
        onClose={() => setModal(null)}
        onConfirm={deactivate}
        loading={busy}
        title="¿Desactivar tu cuenta?"
        message="Saldrás de Platty y no podrás volver a entrar hasta que un administrador la reactive."
        confirmText="Desactivar"
      />

      <Modal isOpen={modal === 'delete'} onClose={() => { setModal(null); setDelPw(''); setDelText(''); }} title="Eliminar tu cuenta" description="Esta acción no se puede deshacer." size="sm">
        <form onSubmit={(e) => { e.preventDefault(); deleteAccount(); }} className="space-y-4">
          <input type="email" autoComplete="username" value={user?.email || ''} readOnly hidden />
          {tienePassword && (
            <Field label="Tu contraseña">
              <PasswordInput value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" data-autofocus="" />
            </Field>
          )}
          <Field label="Escribe ELIMINAR para confirmar">
            <input type="text" value={delText} onChange={(e) => setDelText(e.target.value)} className="field" autoComplete="off" {...(!tienePassword ? { 'data-autofocus': '' } : {})} />
          </Field>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setModal(null)}>Cancelar</Button>
            <Button type="submit" variant="danger" loading={busy} disabled={delText !== 'ELIMINAR' || (tienePassword && !delPw)}>Eliminar para siempre</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
