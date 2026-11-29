import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Destino del proxy configurable: si el 3000 está ocupado (por ejemplo, por
  // un contenedor de Docker), VITE_PROXY_TARGET=http://127.0.0.1:3001 npm run dev.
  const target = env.VITE_PROXY_TARGET || 'http://127.0.0.1:3000';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      // /r/<slug> es el enlace para compartir con vista previa (lo sirve el
      // backend). Va como expresión exacta: una clave '/r' es un prefijo y
      // también se llevaría /recipes/... al backend.
      proxy: {
        '/api': { target, changeOrigin: false },
        '^/r/[^/]+$': { target, changeOrigin: false },
      },
    },
    // Pruebas (npm test): componentes en un DOM simulado, sin estilos.
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      css: false,
      include: ['src/**/*.test.{js,jsx}'],
    },
    build: {
      rollupOptions: {
        output: {
          // Las librerías cambian menos que el código de la app: en su propio
          // archivo quedan en caché entre despliegues.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
          },
        },
      },
    },
  };
});
