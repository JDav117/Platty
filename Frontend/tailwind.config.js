/** @type {import('tailwindcss').Config} */

// Identidad en cuatro capas:
//   brand  — verde petróleo, la identidad. Logo, iconos, enlaces, cromo de la app.
//   accent — mango, apetito y acción. Solo CTA que venden, cifras y badges.
//   cream  — calidez. Fondo del hero claro.
//   ink    — azul noche, soporte. Titulares y base del hero oscuro.
//
// brand-600 es el petróleo #0F766E y brand-400 el turquesa #2DD4BF, de modo que
// el cromo existente (que usaba el 600) cae exactamente sobre el valor elegido.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0FDFA', 100: '#CCFBF1', 200: '#99F6E4', 300: '#5EEAD4', 400: '#2DD4BF',
          500: '#14B8A6', 600: '#0F766E', 700: '#115E59', 800: '#134E4A', 900: '#0F3330',
        },
        accent: {
          50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D', 400: '#FBBF24',
          500: '#F59E0B', 600: '#D97706', 700: '#B45309', 800: '#92400E', 900: '#78350F',
        },
        cream: {
          DEFAULT: '#FFFBF5', 100: '#FFF6E7', 200: '#F6EEDF', 300: '#EFE4D2',
        },
        ink: {
          DEFAULT: '#172033',
          500: '#3D4A63', 600: '#24314A', 700: '#172033', 800: '#0F1626', 900: '#0B1220',
        },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'slide-down': 'slideDown 0.3s ease-out forwards',
        'scale-in': 'scaleIn 0.3s ease-out forwards',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'gradient': 'gradient 6s ease infinite',
        // En modo claro la base crema se queda quieta y el movimiento pasa a los
        // destellos: con tres cremas casi iguales, animar la base no se percibe.
        'glow-drift': 'glowDrift 14s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(24px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideDown: { '0%': { opacity: '0', transform: 'translateY(-12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { '0%': { opacity: '0', transform: 'scale(0.95)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        glow: { '0%': { boxShadow: '0 0 20px rgba(251,191,36,0.2)' }, '100%': { boxShadow: '0 0 40px rgba(251,191,36,0.4)' } },
        gradient: { '0%, 100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        glowDrift: {
          '0%': { transform: 'translate3d(0,0,0) scale(1)', opacity: '0.85' },
          '50%': { transform: 'translate3d(4%,-3%,0) scale(1.12)', opacity: '1' },
          '100%': { transform: 'translate3d(-3%,2%,0) scale(1.05)', opacity: '0.9' },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/forms'), require('@tailwindcss/typography')],
};
