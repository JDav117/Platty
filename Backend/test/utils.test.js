const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-de-al-menos-32-caracteres!!';

const { generateSlug } = require('../src/utils/generateSlug');
const { parseId, buildPagination, orLiteral, escapeLike, cleanSearch } = require('../src/utils/helpers');
const tokens = require('../src/utils/tokens');
const otpGuard = require('../src/utils/otpGuard');
const { firmaValida } = require('../src/middlewares/upload');

test('generateSlug conserva las letras acentuadas', () => {
  assert.equal(generateSlug('Pollo al limón'), 'pollo-al-limon');
  assert.equal(generateSlug('Ñoquis   caseros!!'), 'noquis-caseros');
  assert.equal(generateSlug('Crème brûlée'), 'creme-brulee');
});

test('generateSlug nunca devuelve vacío', () => {
  assert.equal(generateSlug('¡¡!!'), 'receta');
  assert.equal(generateSlug(''), 'receta');
});

test('generateSlug no termina en guion al recortar', () => {
  const slug = generateSlug(`${'a'.repeat(99)} b`);
  assert.ok(slug.length <= 100);
  assert.ok(!slug.endsWith('-'));
});

test('parseId acepta solo enteros positivos', () => {
  assert.equal(parseId('12'), 12);
  assert.equal(parseId(7), 7);
  assert.equal(parseId('12abc'), null);
  assert.equal(parseId('abc'), null);
  assert.equal(parseId('0'), null);
  assert.equal(parseId('-3'), null);
  assert.equal(parseId('99999999999'), null);
  assert.equal(parseId(undefined), null);
});

test('buildPagination limita el tamaño de página', () => {
  assert.deepEqual(buildPagination('2', '10'), { page: 2, limit: 10, offset: 10 });
  assert.equal(buildPagination(1, 100000).limit, 50);
  assert.equal(buildPagination('x', 'y').page, 1);
  assert.equal(buildPagination(-4, 0).limit, 12);
  assert.equal(buildPagination(1, -5).limit, 1);
});

test('orLiteral escapa comas y paréntesis de PostgREST', () => {
  assert.equal(orLiteral('%arroz, pollo%'), '"%arroz, pollo%"');
  assert.equal(orLiteral('a"b'), '"a\\"b"');
});

test('escapeLike neutraliza comodines de ILIKE', () => {
  assert.equal(escapeLike('ana_maria@gmail.com'), 'ana\\_maria@gmail.com');
  assert.equal(escapeLike('100%'), '100\\%');
});

test('cleanSearch recorta y limita', () => {
  assert.equal(cleanSearch('  tacos  '), 'tacos');
  assert.equal(cleanSearch('x'.repeat(500)).length, 80);
  assert.equal(cleanSearch(undefined), '');
});

test('un refresh token no pasa por token de acceso', () => {
  const { token, refreshToken } = tokens.generateTokens({ id: 1, email: 'a@gmail.com', rol: 'usuario', token_version: 3 });
  const acceso = tokens.verifyToken(token);
  const refresco = tokens.verifyToken(refreshToken);
  assert.equal(acceso.token_version, 3);
  assert.equal(acceso.type, undefined);
  assert.equal(refresco.type, 'refresh');
});

test('verifyToken rechaza alg none', () => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ id: 1, rol: 'admin' })).toString('base64url');
  assert.throws(() => tokens.verifyToken(`${header}.${payload}.`));
});

test('OTP de 6 dígitos y comparación segura', () => {
  for (let i = 0; i < 50; i++) assert.match(tokens.generateOtp(), /^\d{6}$/);
  assert.equal(tokens.safeEqual('123456', '123456'), true);
  assert.equal(tokens.safeEqual('123456', '123457'), false);
  assert.equal(tokens.safeEqual('123456', '12345'), false);
});

test('el token de recuperación se guarda como hash', () => {
  const t = tokens.generateResetToken();
  assert.match(t, /^[a-f0-9]{64}$/);
  assert.notEqual(tokens.hashToken(t), t);
  assert.equal(tokens.hashToken(t), tokens.hashToken(t));
});

test('otpGuard agota el código al quinto fallo', () => {
  const email = 'Prueba@Gmail.com';
  otpGuard.reset(email);
  for (let i = 1; i < otpGuard.MAX_ATTEMPTS; i++) assert.equal(otpGuard.registerFailure(email).exhausted, false);
  assert.equal(otpGuard.registerFailure('prueba@gmail.com').exhausted, true);
  assert.equal(otpGuard.isExhausted('PRUEBA@gmail.com'), true);
  otpGuard.reset(email);
  assert.equal(otpGuard.isExhausted(email), false);
});

test('firmaValida reconoce imágenes por sus primeros bytes', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
  const exe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00');
  assert.equal(firmaValida(png), true);
  assert.equal(firmaValida(jpeg), true);
  assert.equal(firmaValida(webp), true);
  assert.equal(firmaValida(exe), false);
});

test('isCloudinaryConfigured rechaza los valores de ejemplo del .env', () => {
  const { isCloudinaryConfigured } = require('../src/config/env');
  const antes = { ...process.env };
  try {
    Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'your_cloud_name', CLOUDINARY_API_KEY: 'your_api_key', CLOUDINARY_API_SECRET: 'your_api_secret' });
    assert.equal(isCloudinaryConfigured(), false);
    Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'platty', CLOUDINARY_API_KEY: '123456789012345', CLOUDINARY_API_SECRET: 'abcDEF123' });
    assert.equal(isCloudinaryConfigured(), true);
    process.env.CLOUDINARY_API_SECRET = '';
    assert.equal(isCloudinaryConfigured(), false);
  } finally {
    for (const k of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
      if (antes[k] === undefined) delete process.env[k]; else process.env[k] = antes[k];
    }
  }
});

test('uploadToCloudinary sin configurar responde 503 con mensaje para el usuario', async () => {
  const { uploadToCloudinary } = require('../src/middlewares/upload');
  const { serverError } = require('../src/utils/helpers');
  const antes = process.env.CLOUDINARY_API_KEY;
  process.env.CLOUDINARY_API_KEY = 'your_api_key';
  try {
    const err = await uploadToCloudinary(Buffer.from('x')).then(() => null, (e) => e);
    assert.equal(err.statusCode, 503);
    let status; let body;
    const res = { status(s) { status = s; return this; }, json(b) { body = b; return this; } };
    const log = console.error; console.error = () => {};
    serverError(res, 'Error al subir avatar', err);
    console.error = log;
    assert.equal(status, 503);
    assert.match(body.message, /no está disponible/);
  } finally {
    if (antes === undefined) delete process.env.CLOUDINARY_API_KEY; else process.env.CLOUDINARY_API_KEY = antes;
  }
});

test('vista previa: escapa el HTML y pide la foto a 1200x630', () => {
  const { escapar, imagenParaRedes } = require('../src/routes/share.routes');
  assert.equal(escapar('<script>alert("x")</script> & \'y\''), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;');
  assert.equal(
    imagenParaRedes('https://res.cloudinary.com/demo/image/upload/v1/yum_yum/a.jpg'),
    'https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/v1/yum_yum/a.jpg'
  );
  assert.match(imagenParaRedes(null), /android-chrome-512x512\.png$/);
});

test('notificar no se avisa a uno mismo ni sin destinatario (no toca la base)', async () => {
  const { notificar } = require('../src/services/notifications.service');
  // Sin base configurada, cualquier intento de escribir fallaría con un log de error.
  const errores = [];
  const log = console.error; console.error = (...a) => errores.push(a.join(' '));
  try {
    await notificar({ usuarioId: 5, actorId: 5, tipo: 'favorito', recetaId: 1 });
    await notificar({ usuarioId: null, actorId: 5, tipo: 'seguidor' });
  } finally { console.error = log; }
  assert.deepEqual(errores, []);
});

test('enlace corto de TikTok: sigue las redirecciones solo dentro de tiktok.com', async () => {
  const { resolverTiktokCorto, prepararVideo } = require('../src/utils/video');
  // fetch simulado: cada URL responde con la redirección indicada.
  const redirige = (mapa) => async (url) => ({ headers: { get: (h) => (h === 'location' ? mapa[url] || null : null) } });

  const ok = await resolverTiktokCorto('https://vm.tiktok.com/ZMabc123/', {
    fetchImpl: redirige({
      'https://vm.tiktok.com/ZMabc123/': 'https://www.tiktok.com/@cocina.ana/video/7234567890123456789?_r=1',
    }),
  });
  assert.equal(ok, 'https://www.tiktok.com/@cocina.ana/video/7234567890123456789');

  // Una redirección hacia otro sitio se corta: el servidor no la visita.
  const visitadas = [];
  const fuera = await resolverTiktokCorto('https://vm.tiktok.com/ZMmalo/', {
    fetchImpl: async (url) => { visitadas.push(url); return { headers: { get: () => 'http://169.254.169.254/latest/meta-data' } }; },
  });
  assert.equal(fuera, null);
  assert.deepEqual(visitadas, ['https://vm.tiktok.com/ZMmalo/']);

  // Sin redirección, o si la red falla, no se inventa nada.
  assert.equal(await resolverTiktokCorto('https://vm.tiktok.com/ZMx/', { fetchImpl: redirige({}) }), null);
  assert.equal(await resolverTiktokCorto('https://vm.tiktok.com/ZMx/', { fetchImpl: async () => { throw new Error('sin red'); } }), null);

  // prepararVideo deja los datos listos o devuelve un mensaje claro.
  const datos = { video_url: 'https://vm.tiktok.com/ZMabc123/', video_tipo: 'tiktok', tiktok_corto: true };
  assert.equal(await prepararVideo(datos, { fetchImpl: redirige({ 'https://vm.tiktok.com/ZMabc123/': 'https://www.tiktok.com/@a/video/7234567890123456789' }) }), null);
  assert.deepEqual(datos, { video_url: 'https://www.tiktok.com/@a/video/7234567890123456789', video_tipo: 'tiktok' });
  const malo = { video_url: 'https://vm.tiktok.com/ZMx/', tiktok_corto: true };
  assert.match(await prepararVideo(malo, { fetchImpl: redirige({}) }), /No pudimos abrir ese enlace de TikTok/);
});

test('correo: con BREVO_API_KEY sale por la API HTTPS de Brevo, no por SMTP', async () => {
  const antes = { key: process.env.BREVO_API_KEY, from: process.env.EMAIL_FROM };
  process.env.BREVO_API_KEY = 'xkeysib-prueba';
  process.env.EMAIL_FROM = 'platty@example.com';
  const { sendEmail } = require('../src/utils/emailService');
  try {
    let pedido;
    const ok = async (url, init) => { pedido = { url, init }; return { ok: true, json: async () => ({ messageId: 'm1' }) }; };
    assert.deepEqual(await sendEmail({ to: 'ana@example.com', subject: 'Hola', html: '<p>Hola</p>', text: 'Hola' }, { fetchImpl: ok }), { messageId: 'm1' });
    assert.equal(pedido.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(pedido.init.headers['api-key'], 'xkeysib-prueba');
    assert.deepEqual(JSON.parse(pedido.init.body), {
      sender: { name: 'Platty', email: 'platty@example.com' },
      to: [{ email: 'ana@example.com' }],
      subject: 'Hola', htmlContent: '<p>Hola</p>', textContent: 'Hola',
    });
    const falla = async () => ({ ok: false, status: 401, json: async () => ({ message: 'Key not found' }) });
    await assert.rejects(sendEmail({ to: 'ana@example.com', subject: 'x', html: 'x', text: 'x' }, { fetchImpl: falla }), /Brevo respondió 401: Key not found/);
  } finally {
    if (antes.key === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = antes.key;
    if (antes.from === undefined) delete process.env.EMAIL_FROM; else process.env.EMAIL_FROM = antes.from;
  }
});
