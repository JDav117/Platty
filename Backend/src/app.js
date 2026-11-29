require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const passport = require('passport');

const errorHandler = require('./middlewares/errorHandler');
const { notFound } = require('./middlewares/errorHandler');
const { apiLimiter } = require('./middlewares/rateLimiter');
const { allowedOrigins } = require('./config/env');

const authRoutes = require('./routes/auth.routes');
const authGoogleRoutes = require('./routes/auth.google.routes');
const usersRoutes = require('./routes/users.routes');
const recipesRoutes = require('./routes/recipes.routes');
const categoriesRoutes = require('./routes/categories.routes');
const commentsRoutes = require('./routes/comments.routes');
const ratingsRoutes = require('./routes/ratings.routes');
const favoritesRoutes = require('./routes/favorites.routes');
const searchRoutes = require('./routes/search.routes');
const shoppingRoutes = require('./routes/shopping.routes');
const shareRoutes = require('./routes/share.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const adminDashboardRoutes = require('./routes/admin/dashboard.routes');
const adminUsersRoutes = require('./routes/admin/users.routes');
const adminRecipesRoutes = require('./routes/admin/recipes.routes');
const adminCategoriesRoutes = require('./routes/admin/categories.routes');
const adminAuditRoutes = require('./routes/admin/audit.routes');
const adminReportsRoutes = require('./routes/admin/reports.routes');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Detrás de un proxy, sin esto req.ip es la IP del proxy: el limitador
// metía a todos los usuarios en el mismo cupo y la auditoría registraba
// siempre la misma dirección.
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy && trustProxy !== 'false') {
  app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === 'true');
}
app.disable('x-powered-by');

// Es una API JSON: no sirve HTML, así que la CSP más estricta posible.
app.use(helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: 'same-site' },
}));

const origins = allowedOrigins();
app.use(cors({
  origin: (origin, cb) => {
    // Sin Origin: curl, apps nativas o el propio servidor. No son navegadores,
    // así que CORS no aplica.
    if (!origin || origins.includes(origin)) return cb(null, true);
    const err = new Error('Origen no permitido por CORS');
    err.statusCode = 403;
    return cb(err);
  },
  credentials: true,
  maxAge: 600,
}));

app.use(compression());
app.use(morgan(isProd ? 'combined' : 'dev', {
  skip: (req) => req.path === '/api/health',
}));
// Las imágenes viajan por multipart (multer); un JSON de 10 MB no tiene uso
// legítimo aquí y solo abría la puerta a peticiones gigantes.
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(passport.initialize());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Bienvenido a Platty API' });
});

// Para el balanceador o el monitor de disponibilidad: no toca la base.
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, status: 'ok', uptime: Math.round(process.uptime()) });
});

app.use('/api', apiLimiter);
// Ninguna respuesta de la API debe quedar en cachés intermedias por defecto.
app.use('/api', (req, res, next) => {
  if (!res.get('Cache-Control')) res.set('Cache-Control', 'no-store');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/auth', authGoogleRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/recipes', recipesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/lista-compras', shoppingRoutes);
app.use('/api/notificaciones', notificationsRoutes);
// Enlace para compartir con vista previa (HTML con Open Graph, fuera de /api).
app.use('/r', shareRoutes);
app.use('/api/admin/dashboard', adminDashboardRoutes);
app.use('/api/admin/users', adminUsersRoutes);
app.use('/api/admin/recipes', adminRecipesRoutes);
app.use('/api/admin/categories', adminCategoriesRoutes);
app.use('/api/admin/audit', adminAuditRoutes);
app.use('/api/admin/reports', adminReportsRoutes);

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
