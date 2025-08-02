/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Noto Sans SC', 'system-ui', 'sans-serif'],
        'display': ['Noto Sans SC', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Custom colors for the investment chart
        'chart': {
          'bg': '#f8fafc',
          'primary': '#1e293b',
          'secondary': '#64748b',
          'accent': '#f97316',
          'positive': '#10b981',
          'negative': '#ef4444',
        },
        // Sector colors for the pie chart background
        'sector': {
          'blue': '#3b82f6',
          'orange': '#f97316',
          'cyan': '#06b6d4',
          'purple': '#8b5cf6',
          'green': '#10b981',
          'pink': '#ec4899',
          'yellow': '#eab308',
          'red': '#ef4444',
          'indigo': '#6366f1',
          'teal': '#14b8a6',
        }
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      fontSize: {
        '2xs': '0.625rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
        '5xl': '3rem',
      },
      aspectRatio: {
        'chart': '1080 / 1350',
      }
    },
  },
  plugins: [],
}