import type { Config } from "tailwindcss";

/**
 * P2PGAMER theme
 * Dark, Discord + Binance inspired. Green accent (#16c784).
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Base surfaces (near-black with green tint)
        base: {
          DEFAULT: "#0a0f0d",
          raised: "#0f1512",
        },
        surface: {
          DEFAULT: "#111815",
          2: "#161e1a",
          3: "#1b251f",
        },
        border: {
          DEFAULT: "#1e2a25",
          strong: "#27352e",
        },
        // Text
        ink: {
          DEFAULT: "#e8efec",
          muted: "#8ba29a",
          faint: "#5d726a",
        },
        // Brand green accent
        brand: {
          DEFAULT: "#16c784",
          hover: "#13b276",
          soft: "rgba(22, 199, 132, 0.12)",
        },
        // Binance-style status colors
        danger: {
          DEFAULT: "#f6465d",
          soft: "rgba(246, 70, 93, 0.12)",
        },
        warning: {
          DEFAULT: "#f0b90b",
          soft: "rgba(240, 185, 11, 0.12)",
        },
        info: {
          DEFAULT: "#3b82f6",
          soft: "rgba(59, 130, 246, 0.12)",
        },
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 10px 30px -12px rgba(0,0,0,0.5)",
        glow: "0 0 0 1px rgba(22,199,132,0.25), 0 10px 40px -12px rgba(22,199,132,0.35)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        shimmer: "shimmer 1.5s infinite",
      },
    },
  },
  plugins: [],
};

export default config;
