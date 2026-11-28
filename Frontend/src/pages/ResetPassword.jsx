import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { authAPI } from '../api';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import { Field, PasswordInput, PasswordMeter } from '../components/ui/Field';
import AuthShell, { FormError } from '../components/auth/AuthShell';
import useDocumentTitle from '../hooks/useDocumentTitle';

const valida = (p) => p.length >= 8 && /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(p) && /\d/.test(p);

export default function ResetPassword() {
  useDocumentTitle('Nueva contraseña');
  const [sp] = useSearchParams();
  const token = sp.get('token');
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <AuthShell title="Este enlace no sirve" subtitle="Le falta información o ya venció. Pide uno nuevo y usa el último que te llegue.">
        <Button as={Link} to="/forgot-password">Pedir otro enlace</Button>
      </AuthShell>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!valida(pw)) { setError('La contraseña necesita 8 caracteres o más, con letras y números.'); return; }
    if (pw !== pw2) { setError('Las dos contraseñas no coinciden.'); return; }
    setLoading(true);
    setError('');
    try {
      await authAPI.resetPassword({ token, contraseña: pw });
      toast.success('Listo. Ya puedes entrar con tu nueva contraseña.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'No pudimos cambiar la contraseña.'));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Crea una contraseña nueva" subtitle="Al guardarla cerraremos tu sesión en todos los dispositivos.">
      <form onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <Field label="Nueva contraseña">
          <PasswordInput value={pw} onChange={(e) => { setPw(e.target.value); setError(''); }} autoComplete="new-password" required autoFocus />
        </Field>
        {pw && <PasswordMeter value={pw} />}
        <Field label="Repite la contraseña">
          <PasswordInput value={pw2} onChange={(e) => { setPw2(e.target.value); setError(''); }} autoComplete="new-password" required />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Guardar contraseña</Button>
      </form>
    </AuthShell>
  );
}
