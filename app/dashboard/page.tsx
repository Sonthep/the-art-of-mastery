import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard · แดชบอร์ด",
};

export default async function DashboardPage() {
  return <DashboardView />;
}
