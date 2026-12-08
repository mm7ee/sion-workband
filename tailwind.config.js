/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: v('navy-950'), 900: v('navy-900'), 800: v('navy-800'), 700: v('navy-700'), 600: v('navy-600') },
        teal: v('teal'),
        orange: v('orange'),
        blue: v('blue'),
        violet: v('violet'),
        red: v('red'),
        green: v('green'),
        amber: v('amber'),
        accent: v('accent'),
        veil: v('veil'),
        onaccent: v('onaccent'),
        ink: { DEFAULT: v('ink'), muted: v('ink-muted'), faint: v('ink-faint') },
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { xl2: '1.25rem' },
      transitionTimingFunction: { snap: 'cubic-bezier(.2,.8,.2,1)' },
    },
  },
  plugins: [],
};
