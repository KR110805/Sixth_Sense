"use client";

import React from "react";
import dynamic from "next/dynamic";

const DemoProtocol = dynamic(
  () => import("../../../components/demo-protocol/DemoProtocol").then((mod) => mod.DemoProtocol),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-[calc(100vh-200px)] text-[#AAB5C2] font-mono text-xs">
        <div className="text-center">
          <span className="material-symbols-outlined text-[48px] text-[#64748B]">account_tree</span>
          <p className="mt-2">Loading Response Protocol Graph Engine…</p>
        </div>
      </div>
    ),
  }
);

export default function SpecializedProtocolPage() {
  return <DemoProtocol />;
}
