/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        storm: ['"Storm Gust"', 'cursive', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        baithak: {
          bg: '#0c0a09',
          cream: '#FAF7F2',
          amber: '#F59E0B',
        }
      },
      screens: {
        '2xl': '1440px',
      },
    },
  },
  plugins: [],
};
