/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      colors: {
        brand: {
          black: '#0A0A0A',
          charcoal: '#1C1C1C',
          stone: '#F5F5F4',
          muted: '#737373',
          border: '#E5E5E5',
        },
      },
    },
  },
  plugins: [],
};
