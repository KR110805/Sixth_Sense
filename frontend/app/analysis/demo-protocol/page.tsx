"use client";

import React from "react";
import dynamic from "next/dynamic";

const DemoProtocol = dynamic(
  () => import("../../../components/demo-protocol/DemoProtocol").then((mod) => mod.DemoProtocol),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <span className="material-symbols-outlined text-slate-300 text-[48px]">model_training</span>
          <p className="text-sm text-stitch-text-muted mt-2">Loading Demo Protocol Editor…</p>
        </div>
      </div>
    ),
  }
);

export default function DemoProtocolPage() {
  return <DemoProtocol />;
}
