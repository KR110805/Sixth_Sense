import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // === Existing tokens (preserved) ===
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

        // === Stitch Design System tokens ===
        "canvas-bg": "#F8F9FA",
        "surface-card": "#FFFFFF",
        "border-subtle": "#E2E8F0",
        "stitch-border-strong": "#CBD5E1",
        "stitch-text-primary": "#0F172A",
        "stitch-text-muted": "#64748B",
        primary: {
          DEFAULT: "#00355f",
          container: "#0f4c81",
        },
        "on-primary": "#ffffff",
        "risk-low": "#10B981",
        "risk-low-surface": "#ECFDF5",
        "risk-low-border": "#A7F3D0",
        "risk-moderate": "#F59E0B",
        "risk-moderate-surface": "#FFFBEB",
        "risk-moderate-border": "#FDE68A",
        "risk-high": "#EA580C",
        "risk-high-surface": "#FFF7ED",
        "risk-high-border": "#FED7AA",
        "risk-critical": "#DC2626",
        "risk-critical-surface": "#FEF2F2",
        "risk-critical-border": "#FECACA",

        // === Maharashtra State Operations Center Light Theme tokens ===
        command: {
          bg: "#F5F6F8",
          panel: "#FFFFFF",
          elevated: "#F0F2F5",
          border: "#D9DDE3",
          "border-strong": "#CBD0D8",
          text: "#171A1F",
          muted: "#5F6670",
          faint: "#9096A2",
          accent: "#1E40AF", // Authoritative navy
          "accent-subtle": "#EFF6FF",
          normal: "#16A34A",
          "normal-bg": "#DCFCE7",
          "normal-border": "#BBF7D0",
          advisory: "#2563EB",
          "advisory-bg": "#DBEAFE",
          "advisory-border": "#BFDBFE",
          warning: "#D97706",
          "warning-bg": "#FEF3C7",
          "warning-border": "#FDE68A",
          high: "#EA580C",
          "high-bg": "#FFEDD5",
          "high-border": "#FED7AA",
          critical: "#DC2626",
          "critical-bg": "#FEE2E2",
          "critical-border": "#FECACA",
        },
      },
      fontFamily: {
        sans: [
          "IBM Plex Sans",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        body: [
          "Work Sans",
          "Inter",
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
      borderRadius: {
        DEFAULT: "0.25rem",
        sm: "0.125rem",
        md: "0.25rem",
        lg: "0.375rem",
        xl: "0.5rem",
      },
      spacing: {
        18: "4.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
