/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: ["class"],
    theme: {
      extend: {
        colors: {
          background: "var(--background)",
          foreground: "var(--foreground)",
          card: "var(--card)",
          "card-foreground": "var(--card-foreground)",
          popover: "var(--popover)",
          "popover-foreground": "var(--popover-foreground)",
          primary: "var(--primary)",
          "primary-foreground": "var(--primary-foreground)",
          secondary: "var(--secondary)",
          "secondary-foreground": "var(--secondary-foreground)",
          muted: "var(--muted)",
          "muted-foreground": "var(--muted-foreground)",
          accent: "var(--accent)",
          "accent-foreground": "var(--accent-foreground)",
          destructive: "var(--destructive)",
          "destructive-foreground": "var(--destructive-foreground)",
          border: "var(--border)",
          input: "var(--input)",
          ring: "var(--ring)",
        },
        borderRadius: {
          lg: "var(--radius)",
          md: "calc(var(--radius) - 2px)",
          sm: "calc(var(--radius) - 4px)",
        },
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