import colors from 'tailwindcss/colors';

// P-learn light theme, matching the pitch deck.
// The pages use slate-950 for the page and slate-100 for text, so the slate scale runs from dark to light here.
const ink = '#10193A';
const slate = {
  50: ink, 100: ink, 200: '#1F2A4D', 300: '#333E61', 400: '#56607F', 500: '#667091',
  600: '#B9C1DA', 700: '#DCE1F0', 800: '#E8EBF6', 900: '#FFFFFF', 950: '#F4F5FB',
};
// Pale text shades were chosen for a dark page, so they become the dark shades.
const darkText = (c) => ({ ...c, 200: c[800], 300: c[800], 400: c[700], 500: c[700] });
// The darkest backgrounds were tints on a dark page, so they become pale tints.
const paleFill = (c) => ({ ...c, 800: c[200], 900: c[200] });
const each = (fn) => Object.fromEntries(
  ['blue', 'green', 'red', 'amber', 'purple', 'indigo'].map((name) => [name, fn(colors[name])]),
);

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        slate,
        ink,
        sun: '#FFB45C',
        chat: '#DCE6F7',
        brand: {
          50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd',
          400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
          800: '#1e40af', 900: '#1e3a8a', 950: '#172554',
        },
      },
      textColor: { white: ink, ...each(darkText) },
      backgroundColor: each(paleFill),
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
