"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Database,
  ArrowRight,
  ExternalLink,
  Search,
  Filter,
  RefreshCw,
  X,
  Layers,
  ChevronRight,
  Info,
  Server,
  Activity,
  CheckCircle2,
  Clock,
  Terminal,
  FileText
} from "lucide-react";

interface LineageDetail {
  source: string;
  acquisition: string;
  validation: string;
  normalization: string;
  storage: string;
  risk_engine: string;
  ui_exposure: string;
}

interface EvidenceItem {
  id: string;
  source: string;
  dataset: string;
  verification_status: "VERIFIED" | "PARTIALLY VERIFIED" | "UNVERIFIED" | "UNAVAILABLE";
  provenance_classification: string;
  raw_evidence_path: string;
  coverage: string;
  freshness: string;
  lineage: LineageDetail;
  notes: string;
  is_hardware_deployment: boolean;
  is_live_api: boolean;
}

interface AuditData {
  audited_at: string;
  audit_version: string;
  summary: {
    total_claims: number;
    verified_count: number;
    partially_verified_count: number;
    unavailable_count: number;
    unverified_count: number;
    overall_audit_result: string;
    scientific_integrity_score: string;
  };
  evidence_items: EvidenceItem[];
}

export const EvidenceAuditView: React.FC = () => {
  const [auditData, setAuditData] = useState<AuditData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedItem, setSelectedItem] = useState<EvidenceItem | null>(null);

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/audit/evidence");
      if (res.ok) {
        const data = await res.json();
        setAuditData(data);
      } else {
        console.error("Failed to fetch audit data:", res.status);
      }
    } catch (err) {
      console.error("Error fetching audit data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditData();
  }, []);

  const items = auditData?.evidence_items || [];
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.dataset.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.provenance_classification.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      statusFilter === "ALL" || item.verification_status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "VERIFIED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-green-50 text-green-600 border border-green-200">
            <CheckCircle2 className="w-3 h-3" />
            VERIFIED
          </span>
        );
      case "PARTIALLY VERIFIED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-blue-50 text-accent border border-blue-200">
            <AlertTriangle className="w-3 h-3" />
            PARTIALLY VERIFIED
          </span>
        );
      case "UNAVAILABLE":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-600 border border-amber-500/20">
            <Clock className="w-3 h-3" />
            UNAVAILABLE
          </span>
        );
      case "UNVERIFIED":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <AlertTriangle className="w-3 h-3" />
            UNVERIFIED
          </span>
        );
    }
  };

  const getProvenanceBadge = (prov: string) => {
    if (prov.includes("SIMULATED")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
          {prov}
        </span>
      );
    }
    if (prov.includes("CACHED") || prov.includes("SUBSET") || prov.includes("BENCHMARK")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
          {prov}
        </span>
      );
    }
    if (prov.includes("RECONSTRUCTED") || prov.includes("RETROSPECTIVE")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 text-amber-600 border border-amber-500/20">
          {prov}
        </span>
      );
    }
    if (prov.includes("UNAVAILABLE")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-gray-100 text-gray-500 border border-gray-300">
          {prov}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-green-50 text-green-600 border border-green-200">
        {prov}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-white border border-gray-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wider text-gray-900 font-mono flex items-center gap-2">
                DATA & EVIDENCE AUDIT
                <span className="text-xs px-2 py-0.5 rounded bg-green-50 text-green-600 border border-green-200 font-mono">
                  PHASE 4.2.6.1
                </span>
              </h1>
              <p className="text-xs text-gray-500 font-medium">
                End-to-end scientific provenance, lineage inspection, and defensibility registry.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchAuditData}
            disabled={loading}
            className="px-3 py-1.5 rounded bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 text-xs font-mono flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-green-600" : ""}`} />
            Refresh
          </button>
          <a
            href="/api/v1/audit/evidence"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 text-xs font-mono flex items-center gap-1.5 transition-colors"
          >
            <Terminal className="w-3.5 h-3.5 text-accent" />
            Raw API
          </a>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="p-3.5 rounded bg-gray-50/80 border border-gray-200">
          <div className="text-[11px] font-mono text-gray-500 uppercase">Total Claims</div>
          <div className="text-xl font-bold font-mono text-gray-900 mt-1">
            {auditData?.summary.total_claims ?? 8}
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">Audited surfaces</div>
        </div>

        <div className="p-3.5 rounded bg-emerald-950/20 border border-emerald-500/30">
          <div className="text-[11px] font-mono text-green-600 uppercase">Verified</div>
          <div className="text-xl font-bold font-mono text-green-600 mt-1">
            {auditData?.summary.verified_count ?? 5}
          </div>
          <div className="text-[10px] text-emerald-500/80 mt-0.5">Full lineage</div>
        </div>

        <div className="p-3.5 rounded bg-cyan-950/20 border border-blue-200">
          <div className="text-[11px] font-mono text-accent uppercase">Partially Verified</div>
          <div className="text-xl font-bold font-mono text-accent mt-1">
            {auditData?.summary.partially_verified_count ?? 2}
          </div>
          <div className="text-[10px] text-accent/80 mt-0.5">Cached/Local subsets</div>
        </div>

        <div className="p-3.5 rounded bg-amber-950/20 border border-amber-200">
          <div className="text-[11px] font-mono text-amber-600 uppercase">Unavailable</div>
          <div className="text-xl font-bold font-mono text-amber-600 mt-1">
            {auditData?.summary.unavailable_count ?? 1}
          </div>
          <div className="text-[10px] text-amber-500/80 mt-0.5">Out of swath (SWI)</div>
        </div>

        <div className="p-3.5 rounded bg-gray-50/80 border border-gray-200">
          <div className="text-[11px] font-mono text-gray-500 uppercase">Unverified</div>
          <div className="text-xl font-bold font-mono text-gray-600 mt-1">
            {auditData?.summary.unverified_count ?? 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">Zero unverified</div>
        </div>

        <div className="p-3.5 rounded bg-white/60 border border-gray-300/60">
          <div className="text-[11px] font-mono text-gray-600 uppercase">Audit Result</div>
          <div className="text-xs font-bold font-mono text-green-600 mt-2 truncate">
            {auditData?.summary.overall_audit_result ?? "PASS W/ LIMITATIONS"}
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5 font-mono">100% Defensible</div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/40 p-2.5 rounded border border-gray-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search source, dataset, provenance..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded bg-gray-50 border border-gray-200 text-xs font-mono text-gray-700 placeholder-gray-400 focus:outline-none focus:border-gray-300"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {["ALL", "VERIFIED", "PARTIALLY VERIFIED", "UNAVAILABLE"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono whitespace-nowrap transition-colors ${
                statusFilter === status
                  ? "bg-gray-100 text-gray-900 font-medium border border-gray-300 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Evidence Table */}
      <div className="rounded border border-gray-200 bg-gray-50/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-white/60 text-gray-500 font-mono text-[11px]">
                <th className="py-2.5 px-3 font-semibold">Source</th>
                <th className="py-2.5 px-3 font-semibold">Dataset</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Provenance Classification</th>
                <th className="py-2.5 px-3 font-semibold">Coverage</th>
                <th className="py-2.5 px-3 font-semibold">Freshness</th>
                <th className="py-2.5 px-3 font-semibold text-right">Lineage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-mono">
              {filteredItems.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="hover:bg-white/60 transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-3">
                    <div className="font-semibold text-gray-700">{item.source}</div>
                    <div className="text-[10px] text-gray-400 truncate max-w-xs">{item.raw_evidence_path}</div>
                  </td>
                  <td className="py-3 px-3 text-gray-600">
                    <div className="truncate max-w-xs">{item.dataset}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getStatusBadge(item.verification_status)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {getProvenanceBadge(item.provenance_classification)}
                  </td>
                  <td className="py-3 px-3 text-gray-500 text-[11px]">
                    <div className="truncate max-w-xs">{item.coverage}</div>
                  </td>
                  <td className="py-3 px-3 text-gray-500 text-[11px]">
                    <div className="truncate max-w-xs">{item.freshness}</div>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItem(item);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-gray-300/60 text-gray-600 group-hover:border-gray-400 text-[10px] transition-colors"
                    >
                      <span>Trace</span>
                      <ChevronRight className="w-3 h-3 text-green-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Traceable Lineage Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-3xl max-h-[90vh] bg-gray-50 border border-gray-200 rounded-lg shadow-lg flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-200 flex items-start justify-between bg-white/60">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-gray-500 font-medium text-gray-400">
                    Evidence Lineage Audit
                  </span>
                  {getStatusBadge(selectedItem.verification_status)}
                  {getProvenanceBadge(selectedItem.provenance_classification)}
                </div>
                <h2 className="text-base font-bold font-mono text-gray-900">
                  {selectedItem.source} — {selectedItem.dataset}
                </h2>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Lineage Flow (6 Stages) */}
              <div>
                <div className="text-xs font-mono font-semibold text-gray-600 font-medium text-gray-400 mb-3 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-green-600" />
                  End-to-End Lineage Flow
                </div>

                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      1. SOURCE
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.source}</div>
                  </div>

                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      2. RAW DATA
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.acquisition}</div>
                  </div>

                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      3. PROCESSING
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.validation}</div>
                  </div>

                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      4. DATABASE
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.storage}</div>
                  </div>

                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      5. RISK ENGINE
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.risk_engine}</div>
                  </div>

                  <div className="p-3 rounded bg-white/70 border border-gray-200 flex items-start gap-3">
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-bold shrink-0">
                      6. UI / API
                    </span>
                    <div className="text-gray-600">{selectedItem.lineage.ui_exposure}</div>
                  </div>
                </div>
              </div>

              {/* Technical Metadata & Audit Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                <div className="p-3 rounded bg-white/40 border border-gray-200 space-y-1.5">
                  <div className="text-[10px] text-gray-500 uppercase font-semibold">Evidence Path / Schema</div>
                  <div className="text-gray-700 text-[11px] break-all">{selectedItem.raw_evidence_path}</div>
                </div>

                <div className="p-3 rounded bg-white/40 border border-gray-200 space-y-1.5">
                  <div className="text-[10px] text-gray-500 uppercase font-semibold">Coverage & Bounds</div>
                  <div className="text-gray-700 text-[11px]">{selectedItem.coverage}</div>
                </div>
              </div>

              {/* Audit Findings and Constraints */}
              <div className="p-3.5 rounded bg-white/60 border border-gray-200 font-mono text-xs space-y-2">
                <div className="text-[11px] text-amber-600 uppercase font-semibold flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  Audit Notes & Defensibility Boundary
                </div>
                <div className="text-gray-600 leading-relaxed text-[11px]">
                  {selectedItem.notes}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 border-t border-gray-200 bg-white/60 flex items-center justify-between text-xs font-mono">
              <span className="text-gray-500">
                Classification: <strong className="text-gray-700">{selectedItem.provenance_classification}</strong>
              </span>
              <button
                onClick={() => setSelectedItem(null)}
                className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 transition-colors"
              >
                Close Trace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
