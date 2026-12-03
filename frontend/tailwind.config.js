/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#005A9C',
          hover: '#004477',
          tint: '#EEF5FA',
        },
        canvas: '#F5F5F5',
        ink: '#111827',
        muted: '#6B7280',
        border: '#E5E7EB',
      },
    },
  },
  plugins: [],
};
