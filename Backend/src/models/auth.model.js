const { getClient } = require('../config/db');
const { escapeLike, parseId } = require('../utils/helpers');
const { safeEqual, hashToken } = require('../utils/tokens');

const PUBLIC_FIELDS = 'id, nombre1, nombre2, apellido1, apellido2, email, bio, avatar_url, rol, is_active, email_verified, token_version, created_at';
const now = () => new Date().toISOString();

const AuthModel = {
  // Búsqueda sin distinguir mayúsculas: las cuentas antiguas pueden tener el
  // email guardado como se escribió ("Ana@Gmail.com"). El valor se escapa
  // porque en ILIKE el "_" de "ana_maria@gmail.com" sería un comodín.
  findByEmail: async (email) => {
    if (!email) return null;
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .ilike('email', escapeLike(String(email).trim()))
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  findById: async (id) => {
    const userId = parseId(id);
    if (!userId) return null;
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select(PUBLIC_FIELDS)
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  // Incluye el hash para que las rutas sepan si la cuenta tiene contraseña
  // (las creadas con Google no la tienen) sin exponerlo hacia afuera.
  findWithPassword: async (id) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, email, contraseña, rol, is_active, token_version')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  findPublicProfile: async (id) => {
    const userId = parseId(id);
    if (!userId) return null;
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, nombre1, apellido1, bio, avatar_url, created_at, is_active')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    if (!data || !data.is_active) return null;
    const { is_active, ...perfil } = data;
    return perfil;
  },

  create: async (userData) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .insert({ ...userData, email_verified: false })
      .select('id, nombre1, apellido1, email, rol, created_at')
      .single();
    if (error) throw error;
    return data;
  },

  setOtp: async (id, code, expiresAt) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ otp_code: code, otp_expires: expiresAt })
      .eq('id', id);
    if (error) throw error;
  },

  clearOtp: async (id) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ otp_code: null, otp_expires: null })
      .eq('id', id);
    if (error) throw error;
  },

  verifyOtp: async (id, code) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('otp_code, otp_expires')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data || !data.otp_code) return { valid: false, reason: 'Código incorrecto' };
    if (!data.otp_expires || new Date(data.otp_expires) < new Date()) return { valid: false, reason: 'Código expirado' };
    if (!safeEqual(data.otp_code, code)) return { valid: false, reason: 'Código incorrecto' };
    return { valid: true };
  },

  markEmailVerified: async (id) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ email_verified: true, otp_code: null, otp_expires: null, updated_at: now() })
      .eq('id', id);
    if (error) throw error;
  },

  update: async (id, data) => {
    const supabase = getClient();
    const { data: result, error } = await supabase
      .from('usuarios')
      .update({ ...data, updated_at: now() })
      .eq('id', id)
      .select(`${PUBLIC_FIELDS}, updated_at`)
      .single();
    if (error) throw error;
    return result;
  },

  updatePassword: async (id, hashedPassword) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ contraseña: hashedPassword, updated_at: now() })
      .eq('id', id);
    if (error) throw error;
  },

  incrementTokenVersion: async (id) => {
    const supabase = getClient();
    const { data, error } = await supabase.rpc('increment_token_version', { user_id: id });
    if (error) throw error;
    return data;
  },

  setActive: async (id, isActive) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ is_active: isActive, updated_at: now() })
      .eq('id', id);
    if (error) throw error;
  },

  deactivate: async (id) => AuthModel.setActive(id, false),

  hardDelete: async (id) => {
    const supabase = getClient();
    const { error } = await supabase.from('usuarios').delete().eq('id', id);
    if (error) throw error;
  },

  // Se guarda el hash del token, nunca el token: quien lea la tabla no puede
  // usar un reset pendiente.
  setResetToken: async (id, token, expiresAt) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ reset_token: hashToken(token), reset_expires: expiresAt })
      .eq('id', id);
    if (error) throw error;
  },

  findByResetToken: async (token) => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('usuarios')
      .select('id, email, is_active, reset_expires')
      .eq('reset_token', hashToken(token))
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  clearResetToken: async (id) => {
    const supabase = getClient();
    const { error } = await supabase
      .from('usuarios')
      .update({ reset_token: null, reset_expires: null })
      .eq('id', id);
    if (error) throw error;
  },
};

module.exports = AuthModel;
