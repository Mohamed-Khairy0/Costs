import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pilot: {
          emerald: "#10b981",
          mint: "#74f2ce",
          ink: "#07100d",
          charcoal: "#111827",
          gold: "#f2c94c",
          danger: "#ef4444",
        },
      },
      boxShadow: {
        glow: "0 20px 60px rgba(16, 185, 129, 0.18)",
        gold: "0 18px 45px rgba(242, 201, 76, 0.16)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "Tahoma", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
