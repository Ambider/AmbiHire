/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#005A9C', hover: '#004477', tint: '#EEF5FA' },
        canvas: '#F5F5F5',
        ink: '#111827',
        muted: '#6B7280',
        border: '#E5E7EB',

        // Landing page tokens (existing app tokens above stay untouched)
        ambi: {
          primary: '#005a9c',
          'primary-hover': '#0067b3',
          navy: '#0f172a',
          'navy-soft': '#1e293b',
          teal: '#0f9d91',
          blue: '#005a9c',
          secondary: '#575f67',
          canvas: '#F5F5F2',
          surface: '#ffffff',
          container: '#ECECE7',
          ink: '#0f172a',
          muted: '#475569',
          faint: '#94a3b8',
          line: '#e2e8f0',
          success: '#10b981',
          error: '#ef4444',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: { card: 'none', float: '0 8px 24px rgba(15, 23, 42, 0.08)' },
      maxWidth: { site: '1280px' },
    },
  },
  plugins: [],
};
