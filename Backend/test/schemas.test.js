const test = require('node:test');
const assert = require('node:assert/strict');

const { registerSchema, loginSchema, resetPasswordSchema, deleteAccountSchema } = require('../src/validations/auth.schema');
const { createRecipeSchema, updateRecipeSchema, extractYoutubeId } = require('../src/validations/recipe.schema');
const { commentUpdateSchema, updateProfileSchema } = require('../src/validations/user.schema');

const opts = { abortEarly: false, stripUnknown: true };

const registro = (extra = {}) => ({
  nombre1: 'Ana', apellido1: 'Ruiz', email: 'ana@gmail.com', contraseña: 'tortilla2024', ...extra,
});

test('el email se normaliza al registrarse', () => {
  const { error, value } = registerSchema.validate(registro({ email: '  Ana@Gmail.COM ' }), opts);
  assert.equal(error, undefined);
  assert.equal(value.email, 'ana@gmail.com');
});

test('el registro rechaza dominios no permitidos', () => {
  const { error } = registerSchema.validate(registro({ email: 'ana@empresa-falsa.xyz' }), opts);
  assert.ok(error);
});

test('la contraseña exige letras y números', () => {
  assert.ok(registerSchema.validate(registro({ contraseña: 'soloLetrasAqui' }), opts).error);
  assert.ok(registerSchema.validate(registro({ contraseña: '12345678' }), opts).error);
  assert.equal(registerSchema.validate(registro(), opts).error, undefined);
});

test('la contraseña no supera los 72 bytes de bcrypt', () => {
  const larga = `${'ñ'.repeat(40)}1`;
  assert.ok(registerSchema.validate(registro({ contraseña: larga }), opts).error);
});

test('login normaliza el email', () => {
  const { value } = loginSchema.validate({ email: 'ANA@gmail.com', contraseña: 'x' }, opts);
  assert.equal(value.email, 'ana@gmail.com');
});

test('reset acepta solo tokens con forma válida', () => {
  assert.ok(resetPasswordSchema.validate({ token: 'nada', contraseña: 'abcdefg1' }, opts).error);
  assert.equal(resetPasswordSchema.validate({ token: 'a'.repeat(64), contraseña: 'abcdefg1' }, opts).error, undefined);
});

test('eliminar cuenta exige la palabra ELIMINAR', () => {
  assert.ok(deleteAccountSchema.validate({ contraseña: 'x' }, opts).error);
  assert.equal(deleteAccountSchema.validate({ contraseña: 'x', confirmacion: 'ELIMINAR' }, opts).error, undefined);
});

const receta = (extra = {}) => ({
  titulo: 'Arepas de queso',
  descripcion: 'Arepas rellenas de queso costeño.',
  tiempo_preparacion: '25',
  dificultad: 'facil',
  categoria_id: '1',
  ingredientes: JSON.stringify([{ nombre: 'Harina', cantidad: '2', unidad: 'tazas' }]),
  pasos: JSON.stringify([{ descripcion: 'Amasar', orden: 1 }]),
  ...extra,
});

test('una receta en multipart se convierte a tipos reales', () => {
  const { error, value } = createRecipeSchema.validate(receta(), opts);
  assert.equal(error, undefined);
  assert.equal(value.tiempo_preparacion, 25);
  assert.equal(value.ingredientes[0].cantidad, 2);
});

test('extractYoutubeId reconoce los formatos de YouTube', () => {
  assert.equal(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ?t=3'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
});

test('el video de YouTube se guarda en forma canónica', () => {
  const { error, value } = createRecipeSchema.validate(receta({ video_url: 'https://youtu.be/dQw4w9WgXcQ', video_tipo: 'youtube' }), opts);
  assert.equal(error, undefined);
  assert.equal(value.video_url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
});

test('no se aceptan videos de dominios arbitrarios ni archivos de video sueltos', () => {
  assert.ok(createRecipeSchema.validate(receta({ video_url: 'https://phishing.example/login' }), opts).error);
  assert.ok(createRecipeSchema.validate(receta({ video_url: 'https://evil.com/tiktok.com/@a/video/7234567890123456789' }), opts).error);
  assert.ok(createRecipeSchema.validate(receta({ video_url: 'https://tiktok.com.evil.com/@a/video/7234567890123456789' }), opts).error);
  // Subir videos en bruto ya no existe: un enlace de Cloudinary no es válido.
  assert.ok(createRecipeSchema.validate(receta({ video_url: 'https://res.cloudinary.com/demo/video/upload/v1/a.mp4' }), opts).error);
  assert.ok(createRecipeSchema.validate(receta({ video_url: 'https://youtu.be/dQw4w9WgXcQ', video_tipo: 'cloudinary' }), opts).error);
});

test('el video de TikTok se reconoce por el enlace y se guarda en forma canónica', () => {
  const v = (url) => createRecipeSchema.validate(receta({ video_url: url }), opts);
  const largo = v('https://www.tiktok.com/@cocina.ana/video/7234567890123456789?is_from_webapp=1&sender_device=pc');
  assert.equal(largo.error, undefined);
  assert.equal(largo.value.video_tipo, 'tiktok');
  assert.equal(largo.value.video_url, 'https://www.tiktok.com/@cocina.ana/video/7234567890123456789');
  assert.equal(v('https://www.tiktok.com/embed/v2/7234567890123456789').value.video_url, 'https://m.tiktok.com/v/7234567890123456789.html');
  // Sin elegir plataforma: un enlace de YouTube se reconoce igual.
  assert.equal(v('https://youtu.be/dQw4w9WgXcQ').value.video_tipo, 'youtube');
  // Los enlaces cortos quedan marcados para resolverse antes de guardar.
  const corto = v('https://vm.tiktok.com/ZMabc123/');
  assert.equal(corto.error, undefined);
  assert.equal(corto.value.tiktok_corto, true);
  assert.equal(v('https://www.tiktok.com/t/ZTabc123/').value.tiktok_corto, true);
});

test('la edición acepta la lista de imágenes a conservar', () => {
  const { error, value } = updateRecipeSchema.validate({ imagenes_conservar: '[3, 9]' }, opts);
  assert.equal(error, undefined);
  assert.deepEqual(value.imagenes_conservar, [3, 9]);
  assert.ok(updateRecipeSchema.validate({ imagenes_conservar: '[1,2,3,4,5,6]' }, opts).error);
});

test('editar un comentario valida el contenido', () => {
  assert.ok(commentUpdateSchema.validate({ contenido: '   ' }, opts).error);
  assert.ok(commentUpdateSchema.validate({ contenido: 'x'.repeat(2001) }, opts).error);
  assert.equal(commentUpdateSchema.validate({ contenido: 'Quedó buenísima' }, opts).error, undefined);
});

test('editar perfil exige al menos un campo', () => {
  assert.ok(updateProfileSchema.validate({}, opts).error);
});

test('porciones: 4 por defecto, entre 1 y 50, y opcional al editar', () => {
  assert.equal(createRecipeSchema.validate(receta(), opts).value.porciones, 4);
  assert.equal(createRecipeSchema.validate(receta({ porciones: '6' }), opts).value.porciones, 6);
  assert.ok(createRecipeSchema.validate(receta({ porciones: '0' }), opts).error);
  assert.ok(createRecipeSchema.validate(receta({ porciones: '51' }), opts).error);
  assert.ok(createRecipeSchema.validate(receta({ porciones: '2.5' }), opts).error);
  const { error, value } = updateRecipeSchema.validate({ titulo: 'Arepas' }, opts);
  assert.equal(error, undefined);
  assert.equal(value.porciones, undefined);
});

test('lista de compras: valida ingredientes, unidades y marcas', () => {
  const { recetaEnListaSchema, itemManualSchema, compradoSchema } = require('../src/validations/shopping.schema');
  const ok = recetaEnListaSchema.validate({ porciones: '6', items: [{ nombre: 'Arroz', cantidad: '1.5', unidad: 'tazas' }, { nombre: 'Sal', cantidad: null, unidad: 'al_gusto' }] }, opts);
  assert.equal(ok.error, undefined);
  assert.equal(ok.value.porciones, 6);
  assert.equal(ok.value.items[0].cantidad, 1.5);
  assert.ok(recetaEnListaSchema.validate({ porciones: 4, items: [] }, opts).error);
  assert.ok(recetaEnListaSchema.validate({ porciones: 4, items: [{ nombre: 'Arroz', cantidad: 1, unidad: 'barriles' }] }, opts).error);
  const manual = itemManualSchema.validate({ nombre: '  Pan  ' }, opts);
  assert.equal(manual.value.nombre, 'Pan');
  assert.equal(manual.value.cantidad, null);
  assert.ok(itemManualSchema.validate({ nombre: '   ' }, opts).error);
  assert.ok(compradoSchema.validate({ ids: [1, 1], comprado: true }, opts).error);
  assert.equal(compradoSchema.validate({ ids: ['3', '4'], comprado: 'true' }, opts).error, undefined);
});
