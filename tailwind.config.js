/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0f14',
        surface: '#111820',
        border: '#1e2d3d',
        accent: '#00d4ff',
        'accent-dim': '#0099bb',
        danger: '#ef4444',
        warning: '#f59e0b',
        safe: '#22c55e',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Barlow Condensed', 'Oswald', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
