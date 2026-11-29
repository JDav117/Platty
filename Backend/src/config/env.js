const Joi = require('joi');

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().port().default(3000),
  SUPABASE_URL: Joi.string().uri().required(),
  SUPABASE_ANON_KEY: Joi.string().allow(''),
  SUPABASE_SERVICE_KEY: Joi.string().required(),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('24h'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  CLOUDINARY_CLOUD_NAME: Joi.string().required(),
  CLOUDINARY_API_KEY: Joi.string().required(),
  CLOUDINARY_API_SECRET: Joi.string().required(),
  SMTP_HOST: Joi.string().default('smtp.gmail.com'),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.boolean().default(false),
  // Con BREVO_API_KEY el correo va por la API de Brevo y SMTP no hace falta
  // (Render gratis bloquea los puertos SMTP).
  BREVO_API_KEY: Joi.string().allow(''),
  SMTP_USER: Joi.when('BREVO_API_KEY', { is: Joi.string().min(1).required(), then: Joi.string().allow(''), otherwise: Joi.string().required() }),
  SMTP_PASS: Joi.when('BREVO_API_KEY', { is: Joi.string().min(1).required(), then: Joi.string().allow(''), otherwise: Joi.string().required() }),
  EMAIL_FROM: Joi.string().email().required(),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
  // Lista separada por comas de orígenes extra permitidos por CORS
  // (por ejemplo, la URL de previsualización del despliegue).
  CORS_ORIGINS: Joi.string().allow('').default(''),
  // Detrás de un proxy (Render, Railway, Nginx) hace falta para que el
  // limitador vea la IP real y no la del proxy. Número de saltos o "false".
  TRUST_PROXY: Joi.alternatives().try(Joi.number().integer().min(0), Joi.boolean()).default(false),
  // Google es opcional: sin credenciales reales el botón se oculta.
  GOOGLE_CLIENT_ID: Joi.string().allow(''),
  GOOGLE_CLIENT_SECRET: Joi.string().allow(''),
  GOOGLE_CALLBACK_URL: Joi.string().uri().allow(''),
}).unknown();

const validateEnv = () => {
  const { error, value } = envSchema.validate(process.env, { abortEarly: false });
  if (error) {
    console.error('Error en variables de entorno:');
    error.details.forEach((d) => console.error('  -', d.message));
    process.exit(1);
  }
  return value;
};

// Un ID de cliente real de Google termina así. El .env de ejemplo traía
// "your_google_client_id", y con él el botón llevaba a un error de Google.
const isGoogleConfigured = () => {
  const id = process.env.GOOGLE_CLIENT_ID || '';
  return id.endsWith('.apps.googleusercontent.com') && Boolean(process.env.GOOGLE_CLIENT_SECRET);
};

// El .env de ejemplo trae "your_cloud_name", "your_api_key"...: con esos
// valores el servidor arranca, pero toda subida de fotos falla con un error
// que el usuario no entiende. Se detecta para avisar al arrancar y responder
// con un mensaje claro.
const PLACEHOLDER = /^(your[_-]|tu[_-]|xxx|changeme)/i;
const isCloudinaryConfigured = () => ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
  .every((k) => { const v = (process.env[k] || '').trim(); return v && !PLACEHOLDER.test(v); });

const allowedOrigins = () => {
  const extra = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return [process.env.FRONTEND_URL || 'http://localhost:5173', ...extra];
};

module.exports = { validateEnv, isGoogleConfigured, isCloudinaryConfigured, allowedOrigins };
