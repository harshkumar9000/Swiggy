/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Roboto', 'Arial', 'sans-serif'],
      },
      colors: {
        lc: {
          orange: '#FC8019',
          'orange-dark': '#E96B0C',
          'orange-soft': '#FFF1E5',
          bg: '#FFFDF9',
          surface: '#FFFFFF',
          ink: '#252525',
          muted: '#777777',
          success: '#16834A',
          warning: '#B7791F',
          danger: '#C83C32',
        },
      },
      borderRadius: {
        card: '20px',
      },
      boxShadow: {
        card: '0 12px 32px rgba(45, 32, 20, 0.08)',
        'card-hover': '0 18px 40px rgba(252, 128, 25, 0.14), 0 8px 20px rgba(45, 32, 20, 0.08)',
        glass: '0 12px 36px rgba(45, 32, 20, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      },
    },
  },
  plugins: [],
};
