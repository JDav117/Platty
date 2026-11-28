import { useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { errorMessage } from '../api/axios';
import Button from '../components/ui/Button';
import AuthShell, { FormError } from '../components/auth/AuthShell';
import useDocumentTitle from '../hooks/useDocumentTitle';

const ESPERA = 60;

// Un solo campo con autocomplete="one-time-code": el teléfono sugiere el
// código del correo o SMS y pegarlo funciona. Seis cajitas separadas rompían
// el autocompletado y el pegado en varios navegadores.
export default function VerifyEmail() {
  useDocumentTitle('Verifica tu correo');
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const resendOtp = useAuthStore((s) => s.resendOtp);
  const user = useAuthStore((s) => s.user);
  const email = params.get('email') || '';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [espera, setEspera] = useState(0);
  const inputRef = useRef(null);
  const formRef = useRef(null);
  const hintId = useId();
  const inputId = useId();

  // Quien llega desde el login sin verificar recibe un código nuevo.
  useEffect(() => {
    if (location.state?.reenviar && email) {
      resendOtp(email).then(() => setEspera(ESPERA)).catch(() => {});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  if (user?.email_verified !== false && user) return <Navigate to="/explorar" replace />;
  if (!email) return <Navigate to="/register" replace />;

  const submit = async (e) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(code)) { setError('El código tiene 6 dígitos.'); inputRef.current?.focus(); return; }
    setLoading(true);
    setError('');
    try {
      const data = await verifyOtp({ email, code });
      if (data.alreadyVerified) {
        toast.success('Tu correo ya estaba verificado. Inicia sesión.');
        navigate('/login', { replace: true });
        return;
      }
      toast.success('Correo verificado. Bienvenido a Platty.');
      navigate('/explorar', { replace: true });
    } catch (err) {
      setError(err.response?.data?.code === 'OTP_EXHAUSTED'
        ? 'Demasiados intentos con este código. Pide uno nuevo abajo.'
        : errorMessage(err, 'El código no es correcto o ya venció.'));
      setCode('');
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const resend = async () => {
    try {
      await resendOtp(email);
      setEspera(ESPERA);
      setError('');
      toast.success('Te enviamos un código nuevo.');
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos reenviar el código.'));
    }
  };

  return (
    <AuthShell
      title="Revisa tu correo"
      subtitle={<>Enviamos un código de 6 dígitos a <strong className="text-fg">{email}</strong>.</>}
      footer={<>¿Correo equivocado? <Link to="/register" className="link">Vuelve a registrarte</Link></>}
    >
      <form ref={formRef} onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <div>
          <label htmlFor={inputId} className="label">Código de verificación</label>
          <p id={hintId} className="mb-2 text-sm text-muted">Vence en 10 minutos. Revisa también la carpeta de spam.</p>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            value={code}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(v);
              setError('');
              // Con el sexto dígito (tecleado o autocompletado) se envía solo.
              if (v.length === 6) setTimeout(() => formRef.current?.requestSubmit(), 0);
            }}
            aria-describedby={hintId}
            aria-invalid={error ? 'true' : undefined}
            className="field h-16 text-center font-display text-3xl font-extrabold tracking-[0.5em] tabular"
            autoFocus
            required
          />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Verificar</Button>
      </form>
      <p className="mt-6 text-center text-muted" aria-live="polite">
        {espera > 0 ? (
          <>Puedes pedir otro código en <span className="font-bold tabular">{espera}</span> s</>
        ) : (
          <>¿No te llegó? <button type="button" onClick={resend} className="link">Enviar otro código</button></>
        )}
      </p>
    </AuthShell>
  );
}
