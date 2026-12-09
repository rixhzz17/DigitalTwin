/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        signal: {
          orange: '#FF6D29',
          orangeHover: '#FF8447',
          orangeGlow: 'rgba(255, 109, 41, 0.25)',
        },
        surface: {
          nearBlack: '#161316',
          deepBrown: '#453027',
          panel: '#1E1A1E',
          panelBorder: '#2E272D',
          hover: '#292328',
          card: '#1B171B',
        },
        text: {
          primary: '#FFFFFF',
          muted: '#BABABA',
          subtle: '#8C8289',
        },
        status: {
          normal: '#22C55E',
          warning: '#F59E0B',
          critical: '#EF4444',
          info: '#06B6D4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'glow-orange': '0 0 25px -5px rgba(255, 109, 41, 0.35)',
        'panel': '0 8px 30px rgba(0, 0, 0, 0.45)',
      }
    },
  },
  plugins: [],
}
