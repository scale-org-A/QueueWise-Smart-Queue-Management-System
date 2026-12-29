/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: {
          DEFAULT: '#0f0e17',
          50: '#f5f5f7',
          100: '#e8e8ed',
          200: '#c5c5d0',
          300: '#9a9aad',
          400: '#6b6b82',
          500: '#4a4a63',
          600: '#2e2e45',
          700: '#1e1e30',
          800: '#14141f',
          900: '#0f0e17',
        },
        vivid: {
          DEFAULT: '#ff6b35',
          light: '#ff8c5a',
          dark: '#e0521c',
        },
        teal: {
          DEFAULT: '#00b4a6',
          light: '#00d4c4',
          dark: '#008a7e',
        },
        amber: {
          DEFAULT: '#ffbe0b',
          light: '#ffd04d',
          dark: '#e0a500',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
        'count-up': 'countUp 0.3s ease forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        slideUp: {
          '0%': { opacity: 0, transform: 'translateY(20px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
