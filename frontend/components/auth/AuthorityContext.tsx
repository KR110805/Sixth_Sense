"use client";

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";

export type AuthorityRole =
  | "STATE_ADMIN"
  | "DISTRICT_ADMIN"
  | "DEOC_OPERATOR"
  | "FIELD_RESPONDER";

export type Permission =
  | "VIEW_STATE"
  | "VIEW_DISTRICT"
  | "VIEW_INCIDENTS"
  | "VERIFY_INCIDENTS"
  | "DISMISS_INCIDENTS"
  | "CREATE_INCIDENT"
  | "TRANSITION_INCIDENT_STAGE"
  | "ESCALATE_TO_STATE"
  | "MANAGE_ALERTS"
  | "ACKNOWLEDGE_ALERTS"
  | "VIEW_RESOURCES"
  | "ASSIGN_RESOURCES"
  | "VIEW_INFRASTRUCTURE"
  | "VIEW_MOBILITY"
  | "VIEW_SHELTERS"
  | "VIEW_FIELD_REPORTS"
  | "SUBMIT_FIELD_REPORT"
  | "USE_COPILOT";

export interface AuthorityUser {
  role: AuthorityRole;
  districtId: string;
  districtName: string;
  displayName: string;
  designation: string;
  agency: string;
  permissions: Permission[];
}

const ROLE_PERMISSIONS: Record<AuthorityRole, Permission[]> = {
  STATE_ADMIN: [
    "VIEW_STATE",
    "VIEW_DISTRICT",
    "VIEW_INCIDENTS",
    "VERIFY_INCIDENTS",
    "DISMISS_INCIDENTS",
    "CREATE_INCIDENT",
    "TRANSITION_INCIDENT_STAGE",
    "ESCALATE_TO_STATE",
    "MANAGE_ALERTS",
    "ACKNOWLEDGE_ALERTS",
    "VIEW_RESOURCES",
    "ASSIGN_RESOURCES",
    "VIEW_INFRASTRUCTURE",
    "VIEW_MOBILITY",
    "VIEW_SHELTERS",
    "VIEW_FIELD_REPORTS",
    "SUBMIT_FIELD_REPORT",
    "USE_COPILOT",
  ],
  DISTRICT_ADMIN: [
    "VIEW_DISTRICT",
    "VIEW_INCIDENTS",
    "VERIFY_INCIDENTS",
    "DISMISS_INCIDENTS",
    "CREATE_INCIDENT",
    "TRANSITION_INCIDENT_STAGE",
    "ESCALATE_TO_STATE",
    "MANAGE_ALERTS",
    "ACKNOWLEDGE_ALERTS",
    "VIEW_RESOURCES",
    "ASSIGN_RESOURCES",
    "VIEW_INFRASTRUCTURE",
    "VIEW_MOBILITY",
    "VIEW_SHELTERS",
    "VIEW_FIELD_REPORTS",
    "SUBMIT_FIELD_REPORT",
    "USE_COPILOT",
  ],
  DEOC_OPERATOR: [
    "VIEW_DISTRICT",
    "VIEW_INCIDENTS",
    "TRANSITION_INCIDENT_STAGE",
    "ESCALATE_TO_STATE",
    "ACKNOWLEDGE_ALERTS",
    "VIEW_RESOURCES",
    "VIEW_INFRASTRUCTURE",
    "VIEW_MOBILITY",
    "VIEW_SHELTERS",
    "VIEW_FIELD_REPORTS",
    "USE_COPILOT",
  ],
  FIELD_RESPONDER: [
    "VIEW_DISTRICT",
    "VIEW_INCIDENTS",
    "SUBMIT_FIELD_REPORT",
    "VIEW_FIELD_REPORTS",
    "USE_COPILOT",
  ],
};

const DEFAULT_USERS: Record<AuthorityRole, (districtId: string) => AuthorityUser> = {
  STATE_ADMIN: () => ({
    role: "STATE_ADMIN",
    districtId: "all",
    districtName: "Maharashtra State",
    displayName: "State Disaster Management Controller",
    designation: "Principal Secretary, Relief & Rehabilitation",
    agency: "Maharashtra State Emergency Operations Center (SEOC)",
    permissions: ROLE_PERMISSIONS.STATE_ADMIN,
  }),
  DISTRICT_ADMIN: (districtId: string) => {
    const formatted = districtId ? districtId.charAt(0).toUpperCase() + districtId.slice(1) : "Pune";
    return {
      role: "DISTRICT_ADMIN",
      districtId: districtId || "pune",
      districtName: formatted,
      displayName: `District Magistrate & Collector, ${formatted}`,
      designation: "District Collector / DDMA Chairman",
      agency: `${formatted} District Disaster Management Authority`,
      permissions: ROLE_PERMISSIONS.DISTRICT_ADMIN,
    };
  },
  DEOC_OPERATOR: (districtId: string) => {
    const formatted = districtId ? districtId.charAt(0).toUpperCase() + districtId.slice(1) : "Pune";
    return {
      role: "DEOC_OPERATOR",
      districtId: districtId || "pune",
      districtName: formatted,
      displayName: `DEOC Duty Officer (${formatted})`,
      designation: "Disaster Management Officer (DMO)",
      agency: `${formatted} District Emergency Operations Center`,
      permissions: ROLE_PERMISSIONS.DEOC_OPERATOR,
    };
  },
  FIELD_RESPONDER: (districtId: string) => {
    const formatted = districtId ? districtId.charAt(0).toUpperCase() + districtId.slice(1) : "Pune";
    return {
      role: "FIELD_RESPONDER",
      districtId: districtId || "pune",
      districtName: formatted,
      displayName: `Team Leader, QRT Unit 4 (${formatted})`,
      designation: "Field Incident Commander",
      agency: "SDRF / Police Rapid Response Team",
      permissions: ROLE_PERMISSIONS.FIELD_RESPONDER,
    };
  },
};

interface AuthorityContextType {
  user: AuthorityUser;
  setDemoRole: (role: AuthorityRole, districtId?: string) => void;
  canViewDistrict: (targetDistrictId: string) => boolean;
  canVerifyIncident: () => boolean;
  canManageAlert: () => boolean;
  canAssignResource: () => boolean;
  canEscalateIncident: () => boolean;
  canViewStateData: () => boolean;
  canSubmitFieldReport: () => boolean;
  canTransitionIncident: () => boolean;
  hasPermission: (permission: Permission) => boolean;
}

const AuthorityContext = createContext<AuthorityContextType | undefined>(undefined);

export const AuthorityProvider: React.FC<{
  children: React.ReactNode;
  initialDistrictId?: string;
  initialRole?: AuthorityRole;
}> = ({ children, initialDistrictId = "pune", initialRole = "DISTRICT_ADMIN" }) => {
  const [currentRole, setCurrentRole] = useState<AuthorityRole>(initialRole);
  const [currentDistrictId, setCurrentDistrictId] = useState<string>(initialDistrictId);

  const user: AuthorityUser = useMemo(() => {
    const factory = DEFAULT_USERS[currentRole] || DEFAULT_USERS.DISTRICT_ADMIN;
    return factory(currentDistrictId);
  }, [currentRole, currentDistrictId]);

  const setDemoRole = (role: AuthorityRole, districtId?: string) => {
    setCurrentRole(role);
    if (districtId) {
      setCurrentDistrictId(districtId.toLowerCase());
    }
  };

  const hasPermission = (permission: Permission): boolean => {
    return user.permissions.includes(permission);
  };

  const canViewDistrict = (targetDistrictId: string): boolean => {
    if (user.role === "STATE_ADMIN") return true;
    return user.districtId.toLowerCase() === targetDistrictId.toLowerCase();
  };

  const canVerifyIncident = (): boolean => hasPermission("VERIFY_INCIDENTS");
  const canManageAlert = (): boolean => hasPermission("MANAGE_ALERTS");
  const canAssignResource = (): boolean => hasPermission("ASSIGN_RESOURCES");
  const canEscalateIncident = (): boolean => hasPermission("ESCALATE_TO_STATE");
  const canViewStateData = (): boolean => hasPermission("VIEW_STATE");
  const canSubmitFieldReport = (): boolean => hasPermission("SUBMIT_FIELD_REPORT");
  const canTransitionIncident = (): boolean => hasPermission("TRANSITION_INCIDENT_STAGE");

  return (
    <AuthorityContext.Provider
      value={{
        user,
        setDemoRole,
        canViewDistrict,
        canVerifyIncident,
        canManageAlert,
        canAssignResource,
        canEscalateIncident,
        canViewStateData,
        canSubmitFieldReport,
        canTransitionIncident,
        hasPermission,
      }}
    >
      {children}
    </AuthorityContext.Provider>
  );
};

export const useAuthority = (): AuthorityContextType => {
  const context = useContext(AuthorityContext);
  if (!context) {
    // Provide a safe fallback for standalone testing
    const fallbackUser = DEFAULT_USERS.DISTRICT_ADMIN("pune");
    return {
      user: fallbackUser,
      setDemoRole: () => {},
      canViewDistrict: (d) => d.toLowerCase() === "pune",
      canVerifyIncident: () => true,
      canManageAlert: () => true,
      canAssignResource: () => true,
      canEscalateIncident: () => true,
      canViewStateData: () => false,
      canSubmitFieldReport: () => true,
      canTransitionIncident: () => true,
      hasPermission: (perm) => fallbackUser.permissions.includes(perm),
    };
  }
  return context;
};
