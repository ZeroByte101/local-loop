import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#0f172a',
        muted: '#64748b',
        card: '#111827',
        accent: '#f59e0b',
        accentSoft: '#fef3c7'
      },
      boxShadow: {
        soft: '0 10px 30px rgba(2, 6, 23, 0.12)'
      },
      backgroundImage: {
        grid: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.2) 1px, transparent 0)'
      }
    }
  },
  plugins: []
};

export default config;
