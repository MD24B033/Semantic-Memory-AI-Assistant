/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--kivi-bg)',
        surface: 'var(--kivi-surface)',
        well: 'var(--kivi-well)',
        border: {
          DEFAULT: 'var(--kivi-border)',
          strong: 'var(--kivi-border-strong)',
        },
        ink: {
          DEFAULT: 'var(--kivi-text)',
          dim: 'var(--kivi-text-dim)',
          faint: 'var(--kivi-text-faint)',
        },
        accent: {
          DEFAULT: 'var(--kivi-accent)',
          foreground: 'var(--kivi-accent-foreground)',
          dim: 'var(--kivi-accent-dim)',
        },
        trace: {
          DEFAULT: 'var(--kivi-trace)',
          dim: 'var(--kivi-trace-dim)',
        },
        danger: 'var(--kivi-danger)',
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
