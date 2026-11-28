import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import { Field, PasswordInput } from '../components/ui/Field';
import AuthShell, { FormError } from '../components/auth/AuthShell';
import GoogleButton from '../components/auth/GoogleButton';
import useDocumentTitle from '../hooks/useDocumentTitle';

const ERRORES_GOOGLE = {
  google_auth_failed: 'No pudimos entrar con Google. Inténtalo de nuevo.',
  google_unavailable: 'El inicio con Google no está disponible ahora mismo.',
  account_disabled: 'Esta cuenta está desactivada. Escribe a soporte para reactivarla.',
  no_tokens: 'No pudimos completar el inicio con Google.',
  invalid_data: 'No pudimos completar el inicio con Google.',
};

export default function Login() {
  useDocumentTitle('Iniciar sesión');
  const login = useAuthStore((s) => s.login);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = location.state?.from?.pathname ? `${location.state.from.pathname}${location.state.from.search || ''}` : '/explorar';
  const [form, setForm] = useState({ email: '', contraseña: '' });
  const [error, setError] = useState(ERRORES_GOOGLE[params.get('error')] || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (params.get('error')) setError(ERRORES_GOOGLE[params.get('error')] || ''); }, [params]);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email: form.email.trim(), contraseña: form.contraseña });
      navigate(from, { replace: true });
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'EMAIL_NOT_VERIFIED') {
        navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}`, { state: { reenviar: true } });
        return;
      }
      setError(errorMessage(err, 'Correo o contraseña incorrectos.'));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Hola de nuevo"
      subtitle="Entra para ver, guardar y calificar recetas."
      footer={<>¿Aún no tienes cuenta? <Link to="/register" state={location.state} className="link">Crea una gratis</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <Field label="Correo">
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" autoComplete="username" inputMode="email" spellCheck={false} required autoFocus />
        </Field>
        <Field label="Contraseña">
          <PasswordInput value={form.contraseña} onChange={(e) => setForm({ ...form, contraseña: e.target.value })} autoComplete="current-password" required />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="link text-sm">¿Olvidaste tu contraseña?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Entrar</Button>
      </form>
      <GoogleButton />
    </AuthShell>
  );
}
