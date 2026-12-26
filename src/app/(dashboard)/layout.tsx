import { ReactNode } from "react";

import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { constructMetadata } from "@/lib/seo/config";

export const metadata = constructMetadata({
  title: "Agent Workspace",
  description: "Private OutreachAI workspace for managing active consumer disputes.",
  path: "/dashboard",
  noIndex: true,
});

interface DashboardRootLayoutProps {
  children: ReactNode;
}

export default function DashboardRootLayout({
  children,
}: DashboardRootLayoutProps) {
  return <DashboardLayout>{children}</DashboardLayout>;
}