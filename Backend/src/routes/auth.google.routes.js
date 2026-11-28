const express = require('express');
const router = express.Router();
const passport = require('../config/passport');
const { isGoogleConfigured } = require('../config/env');
const { generateTokens } = require('../utils/tokens');
require('dotenv').config();

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// El frontend pregunta qué proveedores hay para mostrar u ocultar el botón.
router.get('/providers', (req, res) => {
  res.json({ success: true, data: { google: isGoogleConfigured() } });
});

const requireGoogle = (req, res, next) => {
  if (!isGoogleConfigured()) {
    return res.redirect(`${FRONTEND_URL}/login?error=google_unavailable`);
  }
  next();
};

router.get('/google', requireGoogle, passport.authenticate('google', {
  scope: ['profile', 'email'],
  session: false,
  prompt: 'select_account',
}));

router.get('/google/callback', requireGoogle, (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err) {
      console.error('Error en callback de Google:', err.message);
      return res.redirect(`${FRONTEND_URL}/login?error=google_auth_failed`);
    }
    if (!user) {
      const motivo = info?.message === 'account_disabled' ? 'account_disabled' : 'google_auth_failed';
      return res.redirect(`${FRONTEND_URL}/login?error=${motivo}`);
    }

    const { token, refreshToken } = generateTokens(user);
    // Los tokens van en el fragmento (#), no en la query (?): el fragmento no
    // se envía a ningún servidor, no queda en logs de acceso ni viaja en el
    // Referer. Los datos del usuario ya no viajan: el frontend llama a /me.
    const fragment = new URLSearchParams({ token, refreshToken }).toString();
    res.set('Cache-Control', 'no-store');
    return res.redirect(`${FRONTEND_URL}/auth/google/callback#${fragment}`);
  })(req, res, next);
});

module.exports = router;
