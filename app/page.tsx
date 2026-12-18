import { DashboardView } from "@/components/dashboard/dashboard-view";

/** Default post-login landing page: renders the Personal Development Operations Dashboard. */
export default async function HomePage() {
  return <DashboardView />;
}
