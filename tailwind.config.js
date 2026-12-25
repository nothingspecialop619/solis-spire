/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF3E3',
        cream: '#F3E5C8',
        ink: '#2A211B',
        umber: '#5B4636',
        terracotta: '#C85A3A',
        sunlit: '#E8A838',
        sage: '#5E8A6E',
        dusk: '#3A4A6B',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
