/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#0a2e18',
        },
        soil: {
          50: '#faf6f1',
          100: '#f2e8da',
          200: '#e3cdb1',
          300: '#d0ac80',
          400: '#bc8953',
          500: '#9c6633',
          600: '#7f4f24',
          700: '#653d1c',
          800: '#51311a',
          900: '#3f2614',
        },
        satellite: {
          50: '#eef4fa',
          100: '#d7e5f3',
          200: '#b3cce7',
          300: '#83abd6',
          400: '#5084bf',
          500: '#2f65a3',
          600: '#214d82',
          700: '#193b66',
          800: '#122a48',
          900: '#0b1b2b',
          950: '#06101a',
        },
        wheat: {
          50: '#fdfbf4',
          100: '#f9f3e3',
          200: '#f5e9c8',
          300: '#edd89e',
          400: '#e2c06d',
          500: '#d4a442',
          600: '#b8852b',
        },
      },
      fontFamily: {
        display: ['"Sora"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(11, 27, 43, 0.16)',
        'earth-sm': '0 1px 3px rgba(20, 83, 45, 0.08), 0 1px 2px rgba(11, 27, 43, 0.05)',
        'earth-md': '0 6px 20px rgba(20, 83, 45, 0.09), 0 2px 6px rgba(11, 27, 43, 0.06)',
        'earth-lg': '0 16px 40px rgba(11, 27, 43, 0.14)',
      },
      backgroundImage: {
        'radial-earth':
          'radial-gradient(circle at 20% 10%, rgba(20, 83, 45, 0.14), transparent 45%), radial-gradient(circle at 80% 90%, rgba(156, 102, 51, 0.12), transparent 45%)',
        'radial-satellite':
          'radial-gradient(circle at 15% 20%, rgba(47, 101, 163, 0.35), transparent 50%), radial-gradient(circle at 85% 75%, rgba(20, 83, 45, 0.32), transparent 50%)',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.75' },
          '70%': { transform: 'scale(1.12)', opacity: '0' },
          '100%': { transform: 'scale(1.12)', opacity: '0' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
      animation: {
        'pulse-ring': 'pulse-ring 2.6s cubic-bezier(0.215, 0.61, 0.355, 1) infinite',
        scan: 'scan 4s linear infinite',
      },
    },
  },
  plugins: [],
};
