/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      // Mirrors the CSS custom properties in src/styles.scss (the single source of truth for the palette).
      colors: {
        paper: 'var(--paper)',
        ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)', 3: 'var(--ink-3)' },
        navy: { DEFAULT: 'var(--navy)', deep: 'var(--navy-deep)' },
        blue: { DEFAULT: 'var(--blue)', 600: 'var(--blue-600)', 100: 'var(--blue-100)', 50: 'var(--blue-50)' },
        sand: { 100: 'var(--sand-100)', 200: 'var(--sand-200)', 300: 'var(--sand-300)' },
        clay: 'var(--clay)'
      },
      fontFamily: {
        display: ['Newsreader', 'Iowan Old Style', 'Palatino Linotype', 'Georgia', 'serif'],
        body: ['Figtree', 'Avenir Next', 'Segoe UI', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
