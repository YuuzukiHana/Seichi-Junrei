/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-serif)'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      colors: {
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        canvas: 'var(--bg-canvas)',
        ink: 'var(--ink-primary)',
        'ink-muted': 'var(--ink-secondary)',
        accent: 'var(--accent-primary)',
        'accent-soft': 'var(--accent-soft)',
        'accent-alt': 'var(--accent-secondary)',
        hairline: 'var(--border-hairline)',
      },
      boxShadow: {
        ticket: 'var(--shadow-ticket)',
        glow: 'var(--shadow-glow)',
      },
    },
  },
  plugins: [],
};
