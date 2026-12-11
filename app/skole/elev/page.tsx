import type { Metadata } from "next";
import { StudentApp } from "@/components/skole/StudentApp";

export const metadata: Metadata = { title: "Elevkode – budgetpro Skole" };

// ?demo=1 (from /demodashboard): the pupil's steps without a code; nothing is saved.
export default async function ElevPage({ searchParams }: { searchParams: Promise<{ demo?: string | string[] }> }) {
  const { demo } = await searchParams;
  return <StudentApp demo={demo === "1"} />;
}
