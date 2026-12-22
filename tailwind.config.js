/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--semantic-memory-bg)',
        surface: 'var(--semantic-memory-surface)',
        well: 'var(--semantic-memory-well)',
        border: {
          DEFAULT: 'var(--semantic-memory-border)',
          strong: 'var(--semantic-memory-border-strong)',
        },
        ink: {
          DEFAULT: 'var(--semantic-memory-text)',
          dim: 'var(--semantic-memory-text-dim)',
          faint: 'var(--semantic-memory-text-faint)',
        },
        accent: {
          DEFAULT: 'var(--semantic-memory-accent)',
          foreground: 'var(--semantic-memory-accent-foreground)',
          dim: 'var(--semantic-memory-accent-dim)',
        },
        trace: {
          DEFAULT: 'var(--semantic-memory-trace)',
          dim: 'var(--semantic-memory-trace-dim)',
        },
        danger: 'var(--semantic-memory-danger)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        control: '7px',
      },
      keyframes: {
        'trace-in': {
          '0%': { strokeDashoffset: '1' },
          '100%': { strokeDashoffset: '0' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
