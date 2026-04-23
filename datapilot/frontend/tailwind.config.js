/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        warm: {
          50:  '#faf9f7',
          100: '#f5f2ee',
          200: '#ede8e0',
          300: '#ddd5c8',
          400: '#c9bcab',
          500: '#b5a08d',
          600: '#9a8270',
          700: '#7d6758',
          800: '#5e4d42',
          900: '#3d3028',
        },
        olive: {
          100: '#f0f1e8',
          200: '#dde0cc',
          300: '#c4c9aa',
          400: '#a8ae85',
          500: '#8a9162',
          600: '#6e7450',
          700: '#555a3e',
        },
        slate: {
          blue: '#5b6f8a',
        },
        terra: {
          100: '#f5ede8',
          200: '#e8d0c4',
          300: '#d4a992',
          400: '#c08868',
          500: '#a86a48',
        },
      },
      animation: {
        'fade-in':   'fadeIn 0.35s ease-out',
        'slide-up':  'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)',
        'spin-slow': 'spin 1.4s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
