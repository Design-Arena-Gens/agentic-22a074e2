import type { Config } from 'tailwindcss'

export default {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        desert: {
          900: '#2e1f0f',
          800: '#3b2a17',
        },
      },
      animation: {
        blink: 'blink 1s step-start infinite',
      },
      keyframes: {
        blink: {
          '50%': { opacity: '0.2' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config
