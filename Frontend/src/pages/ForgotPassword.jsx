import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../api';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import AuthShell, { FormError } from '../components/auth/AuthShell';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function ForgotPassword() {
  useDocumentTitle('Recuperar contraseña');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await authAPI.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, 'No pudimos enviar el enlace.'));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        title="Revisa tu correo"
        subtitle={<>Si <strong className="text-fg">{email}</strong> tiene cuenta en Platty, te llegará un enlace para crear una contraseña nueva. Vence en una hora.</>}
        footer={<Link to="/login" className="link">Volver a iniciar sesión</Link>}
      >
        <Button variant="secondary" onClick={() => setSent(false)}>Usar otro correo</Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="¿Olvidaste tu contraseña?"
      subtitle="Escribe tu correo y te enviamos un enlace para crear una nueva."
      footer={<>¿La recordaste? <Link to="/login" className="link">Inicia sesión</Link></>}
    >
      <form onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <Field label="Correo">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" autoComplete="email" inputMode="email" spellCheck={false} required autoFocus />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Enviar enlace</Button>
      </form>
    </AuthShell>
  );
}
