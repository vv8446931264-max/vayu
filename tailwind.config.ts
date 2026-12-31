import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{ts,tsx}',
    './amplify/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vayu: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
        air: {
          good: '#22c55e',
          moderate: '#eab308',
          unhealthy_sensitive: '#f97316',
          unhealthy: '#ef4444',
          very_unhealthy: '#a855f7',
          hazardous: '#7f1d1d',
        },
      },
    },
  },
  plugins: [],
};

export default config;
