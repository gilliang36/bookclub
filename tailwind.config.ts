import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#fbf5ea',
        cream: '#f3e7d3',
        wood: '#6b4226',
        bark: '#4a2e1c',
        ink: '#3b2a20',
        rust: '#b5562f',
        sage: '#7d8f69',
        honey: '#d9a441',
        rose: '#c98579',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        book: '0 1px 2px rgba(74,46,28,.12), 0 8px 20px -8px rgba(74,46,28,.35)',
        card: '0 1px 0 rgba(255,255,255,.6) inset, 0 2px 10px -4px rgba(74,46,28,.25)',
      },
    },
  },
  plugins: [],
}

export default config
