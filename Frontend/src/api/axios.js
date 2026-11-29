import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { API_URL } from '../utils/constants';

// 60 s: en el plan gratis de Render el backend se duerme tras 15 minutos
// sin visitas y la primera petición tarda en despertarlo.
const api = axios.create({ baseURL: API_URL, timeout: 60000 });

api.interceptors.request.use((config) => {
  const t = useAuthStore.getState().token;
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

// Una sola renovación en vuelo: si cinco peticiones fallan a la vez por token
// vencido, las cinco esperan la misma llamada a /auth/refresh.
let refreshing = null;

const refreshSession = async () => {
  const { refreshToken, setTokens, logout } = useAuthStore.getState();
  if (!refreshToken) throw new Error('sin refresh token');
  try {
    const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
    setTokens(data.token, data.refreshToken);
    return data.token;
  } catch (err) {
    logout({ expired: true });
    throw err;
  }
};

api.interceptors.response.use((r) => r, async (err) => {
  const original = err.config;
  const status = err.response?.status;
  const code = err.response?.data?.code;
  const esRutaAuth = original?.url?.startsWith('/auth/') && !original.url.startsWith('/auth/me');

  // Antes cualquier 401 cerraba la sesión, aunque el refresh token siguiera
  // vigente: el usuario perdía lo que estaba escribiendo cada 24 horas.
  if (status === 401 && !original?._retry && !esRutaAuth && useAuthStore.getState().refreshToken && code !== 'TOKEN_REVOKED') {
    original._retry = true;
    try {
      refreshing = refreshing || refreshSession().finally(() => { refreshing = null; });
      const nuevo = await refreshing;
      original.headers.Authorization = `Bearer ${nuevo}`;
      return api(original);
    } catch {
      return Promise.reject(err);
    }
  }

  if ((status === 401 && !esRutaAuth) || code === 'ACCOUNT_DISABLED') {
    if (useAuthStore.getState().token) useAuthStore.getState().logout({ expired: true });
  }
  return Promise.reject(err);
});

// Mensaje legible para un error de la API, sin filtrar detalles técnicos.
export const errorMessage = (err, fallback = 'Algo salió mal. Inténtalo de nuevo.') => {
  if (!err?.response) return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  return err.response.data?.message || fallback;
};

export default api;
