"use client";

import React, { useState, useEffect } from "react";
import { AlertTable, AlertRecord, payloadToRecord } from "../../components/alerts/AlertTable";
import { AlertDetails } from "../../components/alerts/AlertDetails";
import { useDashboard } from "../../components/dashboard/DashboardContext";

export default function AlertsPage() {
  const { activeAlerts, allAlerts } = useDashboard();
  const [selectedAlert, setSelectedAlert] = useState<AlertRecord | null>(null);

  useEffect(() => {
    if (!selectedAlert) {
      if (activeAlerts && activeAlerts.length > 0) {
        setSelectedAlert(payloadToRecord(activeAlerts[0]));
      } else if (allAlerts && allAlerts.length > 0) {
        setSelectedAlert(payloadToRecord(allAlerts[0]));
      }
    } else {
      const updated =
        activeAlerts?.find((a) => a.alert_id === selectedAlert.id) ||
        allAlerts?.find((a) => a.alert_id === selectedAlert.id);
      if (updated) {
        setSelectedAlert(payloadToRecord(updated));
      }
    }
  }, [activeAlerts, allAlerts]);

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col md:flex-row gap-4 overflow-hidden max-w-7xl mx-auto">
      {/* Left: Alerts Management Table */}
      <div className="flex-1 h-full min-w-0 overflow-y-auto">
        <AlertTable
          onSelectAlert={(alt) => setSelectedAlert(alt)}
          selectedAlertId={selectedAlert?.id}
        />
      </div>

      {/* Right: Selected Alert Detail Panel */}
      <div className="hidden lg:flex h-full">
        <AlertDetails
          alert={selectedAlert}
          onClose={() => setSelectedAlert(null)}
        />
      </div>
    </div>
  );
}
