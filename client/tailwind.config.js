/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#4F46E5",
        secondary: "#7C3AED",
        ink: {
          900: "#0B0F1A",
          800: "#111827",
          700: "#1F2937",
          600: "#374151",
          500: "#64748B",
        },
        surface: {
          50: "#FAFAFC",
          100: "#F4F5F9",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "18px",
        xl3: "22px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.06)",
        card: "0 2px 8px rgba(79,70,229,0.06), 0 1px 2px rgba(15,23,42,0.04)",
        lift: "0 12px 32px -8px rgba(79,70,229,0.18), 0 4px 12px -4px rgba(15,23,42,0.08)",
        glow: "0 0 0 1px rgba(79,70,229,0.06), 0 8px 24px -6px rgba(124,58,237,0.25)",
      },
      backdropBlur: {
        xs: "3px",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: 0, transform: "translateY(8px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
      },
      animation: {
        fadeUp: "fadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};