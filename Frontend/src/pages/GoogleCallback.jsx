import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { PageSpinner } from '../components/ui/Spinner';

// El backend devuelve los tokens en el fragmento (#…), que nunca viaja a un
// servidor. Se leen, se borran de la barra de direcciones y se pide /me.
export default function GoogleCallback() {
  const navigate = useNavigate();
  const setTokens = useAuthStore((s) => s.setTokens);
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get('token');
    const refreshToken = hash.get('refreshToken');
    window.history.replaceState(null, '', window.location.pathname);

    if (!token || !refreshToken) {
      navigate('/login?error=no_tokens', { replace: true });
      return;
    }
    setTokens(token, refreshToken);
    checkAuth().then(() => {
      const ok = Boolean(useAuthStore.getState().user);
      navigate(ok ? '/explorar' : '/login?error=google_auth_failed', { replace: true });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <PageSpinner label="Entrando con Google" />;
}
