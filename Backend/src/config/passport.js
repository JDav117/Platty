const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const AuthModel = require('../models/auth.model');
const { getClient } = require('./db');
const { isGoogleConfigured } = require('./env');
require('dotenv').config();

// Sin credenciales reales la estrategia no se registra: antes se registraba
// con el placeholder y el botón de Google terminaba en un error de Google.
if (isGoogleConfigured()) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/api/auth/google/callback',
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const emailInfo = profile.emails?.[0];
      const email = emailInfo?.value?.trim().toLowerCase();
      if (!email) return done(null, false, { message: 'no_email' });
      // Un email que Google no verificó no prueba nada: no puede tomar la
      // cuenta local que ya use esa dirección.
      if (emailInfo.verified === false) return done(null, false, { message: 'email_not_verified' });

      const nombre1 = (profile.name?.givenName || profile.displayName?.split(' ')[0] || 'Usuario').slice(0, 100);
      const apellido1 = (profile.name?.familyName || profile.displayName?.split(' ').slice(1).join(' ') || 'Google').slice(0, 100);
      const foto = profile.photos?.[0]?.value || null;

      let user = await AuthModel.findByEmail(email);

      if (!user) {
        const { data: newUser, error } = await getClient()
          .from('usuarios')
          .insert({
            nombre1,
            apellido1,
            email,
            // Cadena vacía = cuenta sin contraseña. El login con email la rechaza
            // y el perfil ofrece fijar una.
            contraseña: '',
            avatar_url: foto,
            rol: 'usuario',
            email_verified: true,
          })
          .select('id, nombre1, apellido1, email, rol, avatar_url, is_active, token_version, email_verified')
          .single();
        if (error) throw error;
        user = newUser;
      } else {
        // Antes una cuenta desactivada podía volver a entrar por Google.
        if (!user.is_active) return done(null, false, { message: 'account_disabled' });
        const cambios = {};
        if (!user.avatar_url && foto) cambios.avatar_url = foto;
        if (!user.email_verified) cambios.email_verified = true;
        if (Object.keys(cambios).length) await AuthModel.update(user.id, cambios);
      }

      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }));
}

module.exports = passport;
