/** @type {import('tailwindcss').Config} */

// Identidad "naranja apetito" (tomada del logo), como tokens OKLCH en :root
// (src/index.css):
//   brand  — naranja del aro del logo. Acción principal, marca, selección.
//   accent — ámbar, el otro extremo del aro. Estrellas, cifras, destellos.
//   teal   — petróleo, el contraste frío. Bandas y detalles que equilibran el naranja.
//   cream  — el papel de la app en modo claro.
//   ink    — azul noche del nombre "Platty". Texto y papel del modo oscuro.
//
// Además, tokens semánticos que cambian solos con el tema (paper, surface,
// fg, muted, line, field, primary): los componentes ya no repiten `dark:`.
const v = (name) => `oklch(var(--${name}) / <alpha-value>)`;
const scale = (prefix, steps) => Object.fromEntries(steps.map((s) => [s, v(`${prefix}-${s}`)]));

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: scale('brand', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        teal: scale('teal', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        accent: { ...scale('accent', [50, 100, 200, 300, 400, 500, 600, 700]), DEFAULT: v('accent-400'), ink: v('accent-ink') },
        cream: { DEFAULT: v('cream'), 100: v('cream-100'), 200: v('cream-200'), 300: v('cream-300') },
        ink: { DEFAULT: v('ink'), 500: v('ink-500'), 600: v('ink-600'), 700: v('ink'), 800: v('ink-800'), 900: v('ink-900') },

        paper: { DEFAULT: v('paper'), 2: v('paper-2'), 3: v('paper-3') },
        surface: v('surface'),
        fg: v('fg'),
        muted: v('muted'),
        line: v('line'),
        field: v('field'),
        primary: { DEFAULT: v('primary'), hover: v('primary-hover'), ink: v('primary-ink'), soft: v('primary-soft'), text: v('primary-text') },
        focus: v('focus'),
        danger: { DEFAULT: v('danger'), soft: v('danger-soft'), ink: v('danger-ink') },
        success: { DEFAULT: v('success'), soft: v('success-soft') },
      },
      fontFamily: {
        display: ['Gabarito', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Manrope Variable"', 'Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Escala 1.25 sobre 16px; los titulares grandes la extienden.
        xs: ['0.8125rem', { lineHeight: '1.25rem' }],
        sm: ['0.875rem', { lineHeight: '1.375rem' }],
        base: ['1rem', { lineHeight: '1.6rem' }],
        lg: ['1.25rem', { lineHeight: '1.75rem' }],
        xl: ['1.5625rem', { lineHeight: '1.15' }],
        '2xl': ['1.953rem', { lineHeight: '1.1' }],
        '3xl': ['2.441rem', { lineHeight: '1.05' }],
        '4xl': ['3.052rem', { lineHeight: '1.02' }],
        '5xl': ['3.815rem', { lineHeight: '1' }],
        display: ['clamp(3rem, 7vw, 5.25rem)', { lineHeight: '0.98', letterSpacing: '-0.03em' }],
      },
      borderRadius: {
        control: '0.875rem',
        card: '1.25rem',
        tile: '1.5rem',
      },
      boxShadow: {
        card: '0 1px 2px oklch(var(--shadow) / 0.06), 0 12px 28px -18px oklch(var(--shadow) / 0.35)',
        lift: '0 2px 4px oklch(var(--shadow) / 0.06), 0 22px 40px -22px oklch(var(--shadow) / 0.45)',
        dialog: '0 24px 64px -24px oklch(var(--shadow) / 0.55)',
      },
      transitionDuration: { micro: '120ms', short: '220ms', long: '420ms' },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
        in: 'cubic-bezier(0.55, 0, 1, 0.45)',
        'in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      zIndex: { raised: '10', dropdown: '100', sticky: '200', nav: '300', modal: '400', toast: '500' },
      maxWidth: { page: '76rem', prose: '42rem' },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        shimmer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(100%)' } },
        pop: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.32)' }, '100%': { transform: 'scale(1)' } },
        'slide-in': { from: { opacity: '0', transform: 'translateX(var(--from, 24px))' }, to: { opacity: '1', transform: 'none' } },
        drift: { from: { transform: 'translate3d(0,0,0)' }, to: { transform: 'translate3d(0,-50%,0)' } },
      },
      animation: {
        rise: 'rise 520ms cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.4s cubic-bezier(0.65, 0, 0.35, 1) infinite',
        pop: 'pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'slide-in': 'slide-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both',
        drift: 'drift 60s linear infinite',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')({ strategy: 'class' })],
};
