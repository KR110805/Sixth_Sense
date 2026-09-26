"use client";

import React, { useState } from "react";
import { useAuthority, AuthorityRole } from "./AuthorityContext";

export const DemoRoleSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { user, setDemoRole } = useAuthority();
  const [isOpen, setIsOpen] = useState(false);

  const roles: { role: AuthorityRole; label: string; desc: string }[] = [
    {
      role: "DISTRICT_ADMIN",
      label: "District Collector / Admin",
      desc: "Full district authority, verification, resource allocation & escalation",
    },
    {
      role: "DEOC_OPERATOR",
      label: "DEOC Operations Officer",
      desc: "Operational monitoring, stage transitions, alert acknowledge",
    },
    {
      role: "FIELD_RESPONDER",
      label: "Field Unit Commander",
      desc: "Ground-truth field reports, incident updates, site observations",
    },
    {
      role: "STATE_ADMIN",
      label: "State SEOC Controller",
      desc: "State-wide oversight, cross-district allocations, policy escalation",
    },
  ];

  return (
    <div className="relative inline-block text-left font-sans">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2 py-1 rounded bg-white hover:bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] text-[11px] font-mono font-medium transition-colors shadow-2xs"
        title="Switch simulated operational role (RBAC demo)"
        aria-label="Demo role selector"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse"></span>
        <span className="text-[#5F6670] uppercase font-bold text-[9px] tracking-wider">ROLE:</span>
        <span className="font-bold text-[#1E40AF]">{user.role.replace("_", " ")}</span>
        <span className="material-symbols-outlined text-[14px] text-[#5F6670]">arrow_drop_down</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-1.5 w-72 rounded-md bg-white border border-[#D9DDE3] shadow-lg z-50 py-1.5 text-xs text-[#171A1F]">
            <div className="px-3 py-1.5 border-b border-[#D9DDE3] bg-[#F5F6F8]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider">
                  DEMO ROLE CONTEXT
                </span>
                <span className="text-[9px] font-mono px-1 py-0.2 bg-[#FEF3C7] text-[#D97706] rounded border border-[#FDE68A] font-bold">
                  RBAC-READY
                </span>
              </div>
              <p className="text-[10px] text-[#5F6670] mt-0.5 leading-tight">
                Simulates real-world authorization roles. Replaced by JWT in production.
              </p>
            </div>

            <div className="py-1">
              {roles.map((r) => {
                const isSelected = user.role === r.role;
                return (
                  <button
                    key={r.role}
                    onClick={() => {
                      setDemoRole(r.role, user.districtId);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 flex flex-col gap-0.5 hover:bg-[#F5F6F8] transition-colors ${
                      isSelected ? "bg-[#EFF6FF] text-[#1E40AF]" : "text-[#171A1F]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[11px]">{r.label}</span>
                      {isSelected && (
                        <span className="material-symbols-outlined text-[14px] text-[#1E40AF]">
                          check
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#5F6670] leading-tight">{r.desc}</span>
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-1.5 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between text-[10px] text-[#5F6670]">
              <span>Active District: <strong className="text-[#171A1F] uppercase">{user.districtId}</strong></span>
              <span className="font-mono">{user.permissions.length} PERMS</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
