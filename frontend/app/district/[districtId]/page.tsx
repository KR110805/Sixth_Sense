import React from "react";
import { AuthorityProvider } from "../../../components/auth/AuthorityContext";
import { DistrictOperationsDashboard } from "../../../components/district-command/DistrictOperationsDashboard";

export function generateStaticParams() {
  return [
    { districtId: "pune" },
    { districtId: "satara" },
    { districtId: "kolhapur" },
    { districtId: "raigad" },
    { districtId: "thane" },
    { districtId: "mumbai_city" },
    { districtId: "nagpur" },
    { districtId: "nashik" },
  ];
}

export default async function DistrictPage({
  params,
}: {
  params: Promise<{ districtId: string }>;
}) {
  const resolvedParams = await params;
  const districtId = resolvedParams.districtId?.toLowerCase() || "pune";

  return (
    <AuthorityProvider initialDistrictId={districtId} initialRole="DISTRICT_ADMIN">
      <DistrictOperationsDashboard districtId={districtId} />
    </AuthorityProvider>
  );
}
