/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#CC4E0B',
          hover: '#A93E06',
          tint: '#FDF1E8',
        },
        canvas: '#FAF7F4',
        ink: '#26211E',
        muted: '#665C56',
        border: '#E8E2DC',
      },
    },
  },
  plugins: [],
};
