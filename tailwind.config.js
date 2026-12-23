export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
        },
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        canvas: '#F8F9FC',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(15, 23, 42, 0.06)',
        'card': '0 1px 2px rgba(15, 23, 42, 0.03), 0 1px 3px rgba(15, 23, 42, 0.02)',
        'card-hover': '0 10px 24px -8px rgba(79, 70, 229, 0.10), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
        'pill': '0 1px 3px rgba(15, 23, 42, 0.06)',
        'float': '0 18px 40px -12px rgba(15, 23, 42, 0.14)',
      }
    }
  }
};
