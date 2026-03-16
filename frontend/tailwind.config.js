/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./main.jsx", "./App.jsx", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          ink: "#0F172A",
          orange: "#F97316",
          mint: "#0EA5A4",
          slate: "#334155"
        }
      },
      boxShadow: {
        panel: "0 12px 40px rgba(15, 23, 42, 0.12)"
      }
    }
  },
  plugins: []
};

