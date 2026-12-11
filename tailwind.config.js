/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#243b53',
          900: '#102a43',
          950: '#0a1929',
        },
        gold: {
          50: '#fdfaf3',
          100: '#faf0d7',
          200: '#f4dead',
          300: '#ecc67a',
          400: '#e2a944',
          500: '#c98e2a',
          600: '#a86f1e',
          700: '#875419',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(16, 42, 67, 0.06), 0 8px 24px -8px rgba(16, 42, 67, 0.08)',
        'card-hover': '0 4px 12px rgba(16, 42, 67, 0.08), 0 16px 36px -8px rgba(16, 42, 67, 0.14)',
      },
    },
  },
  plugins: [],
};
