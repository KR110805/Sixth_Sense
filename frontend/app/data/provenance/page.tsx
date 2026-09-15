"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Database, FileCheck2, ExternalLink } from "lucide-react";
import { ProvenancePanel } from "../../../components/technical/ProvenancePanel";

export default function ProvenancePage() {
  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      {/* Navigation Breadcrumb Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/data"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Environmental Data</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-white border border-gray-200 text-gray-600 font-mono text-xs">
            Audit Level 3: Immutable Provenance
          </span>
        </div>
      </div>

      {/* Main Provenance Panel */}
      <ProvenancePanel />
    </div>
  );
}
