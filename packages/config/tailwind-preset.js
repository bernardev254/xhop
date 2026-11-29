/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B0D0C",
          soft: "#151915",
          muted: "#3E453E",
        },
        paper: "#F6F6F0",
        cream: "#FBFBF7",
        lime: {
          DEFAULT: "#C8F751",
          400: "#B7ED3F",
          300: "#D8FF8A",
          100: "#EEFFCB",
        },
        violet: "#5B5FEF",
        line: "#E2E4DA",
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11, 13, 12, 0.04), 0 8px 24px rgba(11, 13, 12, 0.05)",
        lift: "0 16px 48px rgba(11, 13, 12, 0.12)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease-out both",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};
