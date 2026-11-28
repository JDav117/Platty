import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import { Field, PasswordInput, PasswordMeter } from '../components/ui/Field';
import AuthShell, { FormError } from '../components/auth/AuthShell';
import GoogleButton from '../components/auth/GoogleButton';
import useDocumentTitle from '../hooks/useDocumentTitle';

const valida = (p) => p.length >= 8 && /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(p) && /\d/.test(p);

export default function Register() {
  useDocumentTitle('Crear cuenta');
  const register = useAuthStore((s) => s.register);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre1: '', apellido1: '', email: '', contraseña: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/explorar" replace />;

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.nombre1.trim().length < 2) errs.nombre1 = 'Al menos 2 letras.';
    if (form.apellido1.trim().length < 2) errs.apellido1 = 'Al menos 2 letras.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Escribe un correo válido.';
    if (!valida(form.contraseña)) errs.contraseña = 'Necesita 8 caracteres o más, con letras y números.';
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const u = await register({ ...form, nombre1: form.nombre1.trim(), apellido1: form.apellido1.trim(), email: form.email.trim() });
      toast.success('Te enviamos un código a tu correo.');
      navigate(`/verify-email?email=${encodeURIComponent(u.email)}`);
    } catch (err) {
      const msg = errorMessage(err, 'No pudimos crear tu cuenta.');
      if (err.response?.status === 409) setErrors({ email: msg });
      else setError(msg);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Crea tu cuenta"
      cook={`${form.nombre1} ${form.apellido1}`}
      subtitle="Publica tus recetas y guarda las que te gusten."
      footer={<>¿Ya tienes cuenta? <Link to="/login" className="link">Inicia sesión</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormError>{error}</FormError>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" error={errors.nombre1}>
            <input value={form.nombre1} onChange={(e) => set('nombre1', e.target.value)} className="field" autoComplete="given-name" maxLength={100} autoFocus />
          </Field>
          <Field label="Apellido" error={errors.apellido1}>
            <input value={form.apellido1} onChange={(e) => set('apellido1', e.target.value)} className="field" autoComplete="family-name" maxLength={100} />
          </Field>
        </div>
        <Field label="Correo" error={errors.email} hint="Gmail, Outlook, Hotmail, Yahoo, iCloud y otros conocidos.">
          <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className="field" autoComplete="email" inputMode="email" spellCheck={false} />
        </Field>
        <Field label="Contraseña" error={errors.contraseña}>
          <PasswordInput value={form.contraseña} onChange={(e) => set('contraseña', e.target.value)} autoComplete="new-password" />
        </Field>
        {form.contraseña && <PasswordMeter value={form.contraseña} />}
        <Button type="submit" size="lg" className="w-full" loading={loading}>Crear cuenta</Button>
      </form>
      <GoogleButton label="Registrarme con Google" />
    </AuthShell>
  );
}
