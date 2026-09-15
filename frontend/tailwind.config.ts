import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#F7F8FA",
        surface: "#FFFFFF",
        "surface-secondary": "#F1F3F5",
        "border-default": "#E5E7EB",
        "border-strong": "#D1D5DB",
        "text-primary": "#111827",
        "text-secondary": "#374151",
        "text-muted": "#6B7280",
        "text-faint": "#9CA3AF",
        accent: {
          DEFAULT: "#2563EB",
          subtle: "#EFF6FF",
          hover: "#1D4ED8",
        },
        risk: {
          low: "#059669",
          "low-bg": "#ECFDF5",
          moderate: "#D97706",
          "moderate-bg": "#FFFBEB",
          high: "#EA580C",
          "high-bg": "#FFF7ED",
          critical: "#DC2626",
          "critical-bg": "#FEF2F2",
        },
        status: {
          healthy: "#059669",
          degraded: "#D97706",
          offline: "#6B7280",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],   // 11px
      },
    },
  },
  plugins: [],
};

export default config;
