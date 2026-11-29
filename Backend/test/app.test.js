const test = require('node:test');
const assert = require('node:assert/strict');

// Estas pruebas no tocan la base: cubren lo que la app responde antes de
// llegar a Supabase (salud, 404, validación, JSON roto, CORS).
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-de-al-menos-32-caracteres!!';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'http://127.0.0.1:1';
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'test';
process.env.FRONTEND_URL = 'http://localhost:5173';

const app = require('../src/app');

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test('GET /api/health responde sin tocar la base', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('una ruta inexistente devuelve 404 en JSON', async () => {
  const res = await fetch(`${base}/api/no-existe`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).success, false);
});

test('JSON malformado es un 400, no un 500', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
    body: '{"email":',
  });
  assert.equal(res.status, 400);
});

test('login sin datos se rechaza en la validación', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.errors.length >= 1);
});

test('una ruta protegida sin token responde 401', async () => {
  const res = await fetch(`${base}/api/users/profile`);
  assert.equal(res.status, 401);
});

test('un token falsificado responde 401', async () => {
  const res = await fetch(`${base}/api/users/profile`, { headers: { Authorization: 'Bearer abc.def.ghi' } });
  assert.equal(res.status, 401);
});

test('CORS rechaza orígenes desconocidos', async () => {
  const res = await fetch(`${base}/api/health`, { headers: { Origin: 'https://sitio-malicioso.example' } });
  // /api/health está antes del limitador pero después de CORS.
  assert.equal(res.status, 403);
});

test('CORS acepta el frontend configurado', async () => {
  const res = await fetch(`${base}/api/health`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('los proveedores de login se informan', async () => {
  const res = await fetch(`${base}/api/auth/providers`);
  assert.equal(res.status, 200);
  assert.equal(typeof (await res.json()).data.google, 'boolean');
});

test('la API no anuncia Express', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('la lista de compras exige sesión', async () => {
  for (const [method, path] of [['GET', '/api/lista-compras'], ['PUT', '/api/lista-compras/recetas/1'], ['PATCH', '/api/lista-compras/comprado'], ['DELETE', '/api/lista-compras']]) {
    const res = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : '{}' });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('la vista previa al compartir es HTML con Open Graph y su propia CSP', async () => {
  const res = await fetch(`${base}/r/nombre%3Cscript%3E`);
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(res.headers.get('content-security-policy'), /default-src 'none'; img-src https:/);
  const html = await res.text();
  assert.match(html, /<meta property="og:image" content="http/);
  assert.doesNotMatch(html, /<script/i);
});

test('notificaciones y seguir exigen sesión; "Siguiendo" sin sesión es 401', async () => {
  const casos = [
    ['GET', '/api/notificaciones'], ['GET', '/api/notificaciones/no-leidas'], ['PATCH', '/api/notificaciones/leidas'],
    ['POST', '/api/users/2/seguir'], ['GET', '/api/recipes?siguiendo=true'],
  ];
  for (const [method, path] of casos) {
    const res = await fetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : '{}' });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});
