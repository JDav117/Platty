import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { useAuthStore } from '../store/authStore';

// jsdom no trae estas APIs del navegador; la app las usa para el tema, las
// animaciones al hacer scroll y la galería.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  });
}
if (!window.IntersectionObserver) {
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
}
if (!window.ResizeObserver) {
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
window.scrollTo = window.scrollTo || (() => {});
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function scrollIntoView() {};

// Cada prueba empieza con el DOM limpio y sin sesión.
afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null, token: null, refreshToken: null, loading: false });
  localStorage.clear();
  vi.unstubAllEnvs();
});
