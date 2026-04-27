/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#F5F2EE',
        foreground: '#1c1917',
        card: {
          DEFAULT: '#FDFCFA',
          foreground: '#1c1917'
        },
        popover: {
          DEFAULT: '#FDFCFA',
          foreground: '#1c1917'
        },
        primary: {
          DEFAULT: '#3A7A8A',
          foreground: '#FFFFFF'
        },
        secondary: {
          DEFAULT: '#D4A88F',
          foreground: '#FFFFFF'
        },
        error: '#B89585',
        info: '#5BA3AF',
        success: '#5A8A7E',
        warning: '#C9A88C',
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)'
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)'
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)'
        },
      }
    },
  },
  plugins: [],
}

