import { useEffect, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { authAPI } from '../../api';
import { API_URL } from '../../utils/constants';

let disponibleCache = null;

// Solo aparece si el backend tiene Google configurado: antes el botón
// estaba siempre y, sin credenciales, terminaba en una página de error.
export default function GoogleButton({ label = 'Continuar con Google' }) {
  const [disponible, setDisponible] = useState(disponibleCache);

  useEffect(() => {
    if (disponibleCache !== null) return;
    authAPI.providers()
      .then(({ data }) => { disponibleCache = Boolean(data.data?.google); setDisponible(disponibleCache); })
      .catch(() => setDisponible(false));
  }, []);

  if (!disponible) return null;

  return (
    <>
      <div className="my-6 flex items-center gap-4 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" />
      </div>
      <a
        href={`${API_URL}/auth/google`}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-control border-2 border-field/60 bg-surface font-bold transition-colors duration-short hover:border-field hover:bg-paper-2"
      >
        <FcGoogle className="h-5 w-5" aria-hidden="true" />{label}
      </a>
    </>
  );
}
