import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"], .dark'],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        serif: ["var(--font-serif)", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        "success-text": "rgb(from color-mix(in oklch, var(--success) 45%, var(--foreground)) r g b / <alpha-value>)",
        "info-text": "rgb(from color-mix(in oklch, var(--chart-2) 45%, var(--foreground)) r g b / <alpha-value>)",
        "warning-text": "rgb(from color-mix(in oklch, var(--chart-1) 45%, var(--foreground)) r g b / <alpha-value>)",
        "error-text": "rgb(from color-mix(in oklch, var(--destructive) 45%, var(--foreground)) r g b / <alpha-value>)",
        background: "rgb(from var(--background) r g b / <alpha-value>)",
        foreground: "rgb(from var(--foreground) r g b / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(from var(--surface) r g b / <alpha-value>)",
          subtle: "rgb(from var(--surface-subtle) r g b / <alpha-value>)",
          raised: "rgb(from var(--surface-raised) r g b / <alpha-value>)",
        },
        card: {
          DEFAULT: "rgb(from var(--card) r g b / <alpha-value>)",
          foreground: "rgb(from var(--card-foreground) r g b / <alpha-value>)",
        },
        popover: {
          DEFAULT: "rgb(from var(--popover) r g b / <alpha-value>)",
          foreground: "rgb(from var(--popover-foreground) r g b / <alpha-value>)",
        },
        primary: {
          DEFAULT: "rgb(from var(--primary) r g b / <alpha-value>)",
          foreground: "rgb(from var(--primary-foreground) r g b / <alpha-value>)",
          hover: "rgb(from var(--primary-hover) r g b / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(from var(--secondary) r g b / <alpha-value>)",
          foreground: "rgb(from var(--secondary-foreground) r g b / <alpha-value>)",
        },
        muted: {
          DEFAULT: "rgb(from var(--muted) r g b / <alpha-value>)",
          foreground: "rgb(from var(--muted-foreground) r g b / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(from var(--accent) r g b / <alpha-value>)",
          hover: "rgb(from var(--accent-hover) r g b / <alpha-value>)",
          foreground: "rgb(from var(--accent-foreground) r g b / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "rgb(from var(--destructive) r g b / <alpha-value>)",
          foreground: "rgb(from var(--destructive-foreground) r g b / <alpha-value>)",
        },
        success: {
          DEFAULT: "rgb(from var(--success) r g b / <alpha-value>)",
          foreground: "rgb(from var(--success-foreground) r g b / <alpha-value>)",
        },
        border: {
          DEFAULT: "rgb(from var(--border) r g b / <alpha-value>)",
          strong: "rgb(from var(--ring) r g b / <alpha-value>)",
        },
        input: "rgb(from var(--input) r g b / <alpha-value>)",
        ring: "rgb(from var(--ring) r g b / <alpha-value>)",
        sidebar: {
          DEFAULT: "rgb(from var(--sidebar) r g b / <alpha-value>)",
          foreground: "rgb(from var(--sidebar-foreground) r g b / <alpha-value>)",
          primary: "rgb(from var(--sidebar-primary) r g b / <alpha-value>)",
          "primary-foreground": "rgb(from var(--sidebar-primary-foreground) r g b / <alpha-value>)",
          accent: "rgb(from var(--sidebar-accent) r g b / <alpha-value>)",
          "accent-foreground": "rgb(from var(--sidebar-accent-foreground) r g b / <alpha-value>)",
          border: "rgb(from var(--sidebar-border) r g b / <alpha-value>)",
          ring: "rgb(from var(--sidebar-ring) r g b / <alpha-value>)",
        },
        chart: {
          1: "rgb(from var(--chart-1) r g b / <alpha-value>)",
          2: "rgb(from var(--chart-2) r g b / <alpha-value>)",
          3: "rgb(from var(--chart-3) r g b / <alpha-value>)",
          4: "rgb(from var(--chart-4) r g b / <alpha-value>)",
          5: "rgb(from var(--chart-5) r g b / <alpha-value>)",
        },

        // Backward compatibility mappings for existing component tokens
        "text-primary": "rgb(from var(--foreground) r g b / <alpha-value>)",
        "text-secondary": "rgb(from var(--muted-foreground) r g b / <alpha-value>)",
        "text-tertiary": "rgb(from var(--muted-foreground) r g b / <alpha-value>)",
        "surface-base": "rgb(from var(--surface) r g b / <alpha-value>)",
        "surface-muted": "rgb(from var(--surface-subtle) r g b / <alpha-value>)",
        "surface-raised": "rgb(from var(--surface-raised) r g b / <alpha-value>)",
        "surface-strong": "rgb(from var(--accent) r g b / <alpha-value>)",
        "action-primary": "rgb(from var(--primary) r g b / <alpha-value>)",
        "action-primary-text": "rgb(from var(--primary-foreground) r g b / <alpha-value>)",
        "action-secondary": "rgb(from var(--secondary) r g b / <alpha-value>)",
        "action-secondary-text": "rgb(from var(--secondary-foreground) r g b / <alpha-value>)",
        "action-focus": "rgb(from var(--ring) r g b / <alpha-value>)",
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
        sm: "calc(var(--radius) - 2px)",
        md: "var(--radius)",
        lg: "calc(var(--radius) + 2px)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 8px)",
        xs: "calc(var(--radius) - 4px)",
      },
      maxWidth: {
        content: "1120px",
      },
      boxShadow: {
        theme: "var(--shadow-offset-x) var(--shadow-offset-y) var(--shadow-blur) var(--shadow-spread) var(--shadow-color)",
        paper: "0 1px 2px rgba(0, 0, 0, 0.05)",
        "paper-elevated": "0 4px 12px rgba(0, 0, 0, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
