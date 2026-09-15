"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, Code2, Database, Shield, Check, Copy } from "lucide-react";
import { FusionResponse } from "../../lib/api";

interface FusionTechnicalPanelProps {
  fusion: FusionResponse | null;
}

export const FusionTechnicalPanel: React.FC<FusionTechnicalPanelProps> = ({ fusion }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!fusion) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(fusion, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-gray-200 rounded overflow-hidden">
      {/* Accordion Toggle Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 sm:p-4 text-left hover:bg-gray-50 transition-colors"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-accent" />
          <span className="text-xs font-bold font-mono text-gray-700 font-medium text-gray-400">
            Phase 4.5 Risk Fusion Technical Verification & Governance
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-300">
            {fusion.model_version}
          </span>
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-500" />
        )}
      </button>

      {/* Expanded Content */}
      {isOpen && (
        <div className="p-4 border-t border-gray-200 space-y-4 bg-gray-50/40">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
              <span className="text-[10px] text-gray-400 uppercase block">Engine Model Version</span>
              <span className="text-accent font-semibold">{fusion.model_version}</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
              <span className="text-[10px] text-gray-400 uppercase block">Inference Timestamp</span>
              <span className="text-gray-600 font-semibold">{fusion.timestamp}</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border border-gray-200">
              <span className="text-[10px] text-gray-400 uppercase block">Evidence Completeness</span>
              <span className="text-green-600 font-semibold">
                {(fusion.data_quality.evidence_completeness * 100).toFixed(0)}% (
                {fusion.data_quality.sources_present}/{fusion.data_quality.sources_total} sources)
              </span>
            </div>
          </div>

          {/* Evidence Contribution Audit Table */}
          <div className="space-y-2">
            <span className="text-xs font-mono font-bold text-gray-600 font-medium text-gray-400 block">
              Mathematical Weight & Evidence Audit
            </span>
            <div className="overflow-x-auto border border-gray-200 rounded">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-white border-b border-gray-200 text-gray-500 text-[11px]">
                  <tr>
                    <th className="p-2.5">Source</th>
                    <th className="p-2.5">Available</th>
                    <th className="p-2.5 text-right">Raw Signal</th>
                    <th className="p-2.5 text-right">Nominal Weight</th>
                    <th className="p-2.5 text-right">Active Weight</th>
                    <th className="p-2.5 text-right">Contribution</th>
                    <th className="p-2.5">Provenance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-gray-50">
                  {fusion.evidence_contributions.map((c) => (
                    <tr key={c.source} className="hover:bg-white/40">
                      <td className="p-2.5 font-bold text-gray-700 uppercase">{c.source}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            c.available ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                          }`}
                        >
                          {c.available ? "YES" : "NO"}
                        </span>
                      </td>
                      <td className="p-2.5 text-right text-gray-700">
                        {c.available ? c.raw_score.toFixed(1) : "—"}
                      </td>
                      <td className="p-2.5 text-right text-gray-500">
                        {(c.weight * 100).toFixed(0)}%
                      </td>
                      <td className="p-2.5 text-right text-accent font-semibold">
                        {(c.active_weight * 100).toFixed(1)}%
                      </td>
                      <td className="p-2.5 text-right text-amber-600 font-bold">
                        {c.available ? `+${c.weighted_contribution.toFixed(2)}` : "0.00"}
                      </td>
                      <td className="p-2.5 text-[10px] text-gray-500 truncate max-w-xs" title={c.provenance || ""}>
                        {c.provenance || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Governance Note */}
          <div className="p-3 bg-gray-50/80 rounded border border-gray-200 text-xs font-mono space-y-1">
            <div className="flex items-center gap-1.5 text-gray-500 font-bold uppercase text-[11px]">
              <Shield className="w-3.5 h-3.5 text-accent" />
              <span>Governance & Explainability Policy</span>
            </div>
            <p className="text-gray-500 text-[11px] leading-relaxed">
              {fusion.governance_note}
            </p>
          </div>

          {/* Raw JSON Payload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-gray-500 uppercase">
                Raw Ingestion JSON Payload
              </span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 hover:bg-gray-100 text-[10px] font-mono text-gray-600 transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "COPIED" : "COPY JSON"}</span>
              </button>
            </div>
            <pre className="p-3 bg-gray-50 rounded border border-gray-200 text-[11px] font-mono text-gray-600 overflow-x-auto max-h-64 leading-relaxed">
              {JSON.stringify(fusion, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
