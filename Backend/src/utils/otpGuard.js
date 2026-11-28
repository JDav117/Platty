// Límite de intentos por cuenta para el código OTP.
//
// El limitador por IP (10 peticiones / 15 min) no basta: con un millón de
// combinaciones y varias IPs, un código de 6 dígitos vivo 10 minutos se puede
// adivinar. Aquí, al quinto fallo sobre el mismo código, el código se anula y
// hay que pedir otro. Vive en memoria porque cuenta fallos de ventanas cortas;
// con varias instancias, cada una aplica su propio tope (siguen siendo 5 por
// instancia y por código, no un millón).

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map();

const keyFor = (email) => String(email || '').trim().toLowerCase();

const sweep = () => {
  const now = Date.now();
  for (const [k, v] of attempts) {
    if (now - v.first > WINDOW_MS) attempts.delete(k);
  }
};

const registerFailure = (email) => {
  sweep();
  const k = keyFor(email);
  const entry = attempts.get(k) || { count: 0, first: Date.now() };
  entry.count += 1;
  attempts.set(k, entry);
  return { count: entry.count, exhausted: entry.count >= MAX_ATTEMPTS };
};

const isExhausted = (email) => {
  sweep();
  const entry = attempts.get(keyFor(email));
  return Boolean(entry && entry.count >= MAX_ATTEMPTS);
};

const reset = (email) => {
  attempts.delete(keyFor(email));
};

module.exports = { registerFailure, isExhausted, reset, MAX_ATTEMPTS };
