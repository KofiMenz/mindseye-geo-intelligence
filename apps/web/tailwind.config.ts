import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#071B33',
          50: '#F0F5FA',
          100: '#DCE8F4',
          200: '#B7D1E9',
          300: '#8AB4DC',
          400: '#5D97CF',
          500: '#387AB8',
          600: '#25609B',
          700: '#1B4A7A',
          800: '#12355C',
          900: '#0B2340',
          950: '#071B33',
        },
        geo: {
          DEFAULT: '#0879D1',
          light: '#4AA3E0',
          dark: '#065A9E',
        },
        teal: {
          DEFAULT: '#16B89A',
          light: '#4FD1BE',
          dark: '#0E8F77',
        },
        cloud: '#F5F7FA',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
