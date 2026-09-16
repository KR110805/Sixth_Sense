"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { TechnicalDataDrawer } from "../dashboard/TechnicalDataDrawer";

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas-bg text-stitch-text-primary antialiased font-sans">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[240px] h-full bg-white shadow-md z-10">
            <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Operational Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-canvas-bg">
        <TopBar onToggleMobile={() => setMobileMenuOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto bg-canvas-bg p-6">
          {children}
        </main>
      </div>

      {/* Global Technical Drawer */}
      <TechnicalDataDrawer />
    </div>
  );
};
