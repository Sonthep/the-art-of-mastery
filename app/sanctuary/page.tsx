import type { Metadata } from "next";
import { SanctuaryView } from "@/components/sanctuary/sanctuary-view";

export const metadata: Metadata = {
  title: "Sanctuary · วิหารแห่งปัญญา",
};

export default async function SanctuaryPage() {
  return <SanctuaryView />;
}
