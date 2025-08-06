/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: ["class"],
    theme: {
      extend: {
        animation: {
          "fade-in": "fadeIn 0.2s ease-in-out",
          "slide-in": "slideIn 0.3s ease-out",
          "fade-in-up": "fadeInUp 0.6s ease-out",
          "scale-in": "scaleIn 0.4s ease-out",
          "bounce-gentle": "bounceGentle 2s ease-in-out infinite",
          "pulse-slow": "pulseSlow 3s ease-in-out infinite",
        },
      },
    },
    plugins: [],
  }