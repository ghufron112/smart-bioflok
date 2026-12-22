/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          900: '#0a1e4a',
          800: '#0f285e',
          700: '#163578',
        },
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          500: '#1677ff',
          600: '#0d63e5',
        },
      },
      boxShadow: {
        card: '0 4px 18px -2px rgba(15, 39, 85, 0.06), 0 1px 4px rgba(15, 39, 85, 0.04)',
        'card-hover': '0 8px 24px -4px rgba(15, 39, 85, 0.10)',
      },
    },
  },
  plugins: [],
};
