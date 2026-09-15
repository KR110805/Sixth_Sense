"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, FileCheck2 } from "lucide-react";
import { EvidenceAuditView } from "../../../components/audit/EvidenceAuditView";

export default function AuditPage() {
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
          <Link
            href="/data/provenance"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-gray-200 hover:border-gray-300 text-gray-600 font-mono text-xs transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-green-600" />
            <span>Provenance Registry</span>
          </Link>
          <span className="px-2.5 py-1 rounded bg-emerald-950/40 border border-emerald-500/30 text-green-600 font-mono text-xs">
            Audit Level: Scientific Traceability
          </span>
        </div>
      </div>

      {/* Main Audit View Component */}
      <EvidenceAuditView />
    </div>
  );
}
