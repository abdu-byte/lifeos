/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          DEFAULT: "#080B12",
          panel: "#0E1320",
          raised: "#141B2B",
          border: "rgba(255,255,255,0.07)",
        },
        ink: {
          DEFAULT: "#E9ECF6",
          muted: "#8B93AB",
          faint: "#5B6376",
        },
        violet: {
          DEFAULT: "#7C5CFC",
          soft: "#9B82FF",
        },
        cyan: {
          DEFAULT: "#22D3EE",
        },
        mint: {
          DEFAULT: "#34D399",
        },
        amber: {
          DEFAULT: "#FBBF24",
        },
        rose: {
          DEFAULT: "#FB7185",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.35)",
        glow: "0 0 40px rgba(124,92,252,0.25)",
      },
      backgroundImage: {
        "aurora": "radial-gradient(ellipse 80% 50% at 20% -10%, rgba(124,92,252,0.25), transparent), radial-gradient(ellipse 60% 40% at 90% 10%, rgba(34,211,238,0.15), transparent)",
        "brand-gradient": "linear-gradient(135deg, #7C5CFC 0%, #22D3EE 100%)",
      },
      animation: {
        "fade-up": "fadeUp .5s ease both",
        "pulse-soft": "pulseSoft 2.4s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: 0, transform: "translateY(10px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%,100%": { opacity: 1 },
          "50%": { opacity: .6 },
        },
      },
    },
  },
  plugins: [],
}

