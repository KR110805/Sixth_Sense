import type { Metadata } from "next";
import "./globals.css";
import { DashboardProvider } from "../components/dashboard/DashboardContext";
import { AppShell } from "../components/layout/AppShell";

export const metadata: Metadata = {
  title: "SIH26001 — Landslide Risk Monitoring & Early Warning System",
  description:
    "Geospatial Disaster Management & Risk Assessment Platform for the North Eastern Region",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-background text-text-primary antialiased overflow-hidden">
        <DashboardProvider>
          <AppShell>{children}</AppShell>
        </DashboardProvider>
      </body>
    </html>
  );
}
