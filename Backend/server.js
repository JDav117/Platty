require('dotenv').config();
const { validateEnv, isCloudinaryConfigured } = require('./src/config/env');

// Antes las variables se validaban en un módulo que nadie llamaba: un .env
// incompleto arrancaba el servidor y fallaba en la primera petición real.
validateEnv();

const bcrypt = require('bcrypt');
const app = require('./src/app');
const { testConnection, getClient } = require('./src/config/db');

const PORT = process.env.PORT || 3000;

// La migración inicial siembra admin@platty.app con la contraseña "admin123".
// Si sigue igual, se avisa en cada arranque hasta que se cambie.
const avisarAdminPorDefecto = async () => {
  try {
    const { data } = await getClient()
      .from('usuarios')
      .select('contraseña')
      .eq('email', 'admin@platty.app')
      .maybeSingle();
    if (data?.contraseña && await bcrypt.compare('admin123', data.contraseña)) {
      console.warn('AVISO: admin@platty.app aún usa la contraseña sembrada "admin123". Cámbiala desde Perfil > Seguridad.');
    }
  } catch {
    // Solo es un aviso: no debe impedir el arranque.
  }
};

const start = async () => {
  try {
    await testConnection();
    console.log('Conectado a Supabase (PostgreSQL)');
    avisarAdminPorDefecto();
    if (!isCloudinaryConfigured()) {
      console.warn('Aviso: Cloudinary no está configurado (CLOUDINARY_* en .env tiene valores de ejemplo). Subir fotos y avatares no funcionará.');
    }

    const server = app.listen(PORT, () => {
      console.log(`Platty API corriendo en http://localhost:${PORT}`);
    });

    // Cierre ordenado: el proveedor envía SIGTERM al redesplegar; se terminan
    // las peticiones en curso en lugar de cortarlas a la mitad.
    const shutdown = (signal) => {
      console.log(`${signal} recibido, cerrando…`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Error al iniciar el servidor:', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (reason) => {
  console.error('Promesa rechazada sin manejar:', reason);
});

start();
