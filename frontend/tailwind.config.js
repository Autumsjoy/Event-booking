/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#EEF0F6',
        ink: { DEFAULT: '#151A33', soft: '#4B5273', faint: '#8187A6' },
        stub: { DEFAULT: '#3D3BF3', dark: '#2B29C9', wash: '#E7E7FE' },
        marigold: '#FFD23F',
        ok: '#14825F',
        danger: '#D6453D',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
