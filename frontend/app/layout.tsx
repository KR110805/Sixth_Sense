import type { Metadata } from "next";
import "./globals.css";
import { DashboardProvider } from "../components/dashboard/DashboardContext";
import { AppShell } from "../components/layout/AppShell";

export const metadata: Metadata = {
  title: "SIXTH SENSE — Maharashtra State Disaster Management | State Operations Center",
  description:
    "Government of Maharashtra State Emergency Operations Center (SEOC). Multi-hazard disaster monitoring, geospatial operations, district intelligence, and coordinated emergency response.",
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
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=Work+Sans:wght@400;500;600&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F5F6F8] text-[#171A1F] antialiased overflow-hidden font-sans">
        <DashboardProvider>
          <AppShell>{children}</AppShell>
        </DashboardProvider>
      </body>
    </html>
  );
}
