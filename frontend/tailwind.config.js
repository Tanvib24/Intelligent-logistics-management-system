/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#FF9F1C', // Highlight color
          50: '#FFF8ED',
          100: '#FFEED4',
          200: '#FFD9A8',
          300: '#FFC271',
          400: '#FFA338',
          500: '#FF9F1C',
          600: '#F07D00',
          700: '#C75F02',
          800: '#9E4A0B',
          900: '#7F3E0C',
        },
        background: {
          DEFAULT: '#FFF3E6', // Cream background
          light: '#FFFBF5',
          lighter: '#FFFFFF',
        },
        text: {
          DEFAULT: '#2B1E14', // Dark brown text
          muted: '#5D4A3A',
          dark: '#1A1108',
        },
        card: {
          DEFAULT: '#FFFBF5', // Light cream card background
          light: '#FFFFFF',
        },
      },
    },
  },
  plugins: [],
}
