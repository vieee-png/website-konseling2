import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClientDashboard } from "@/components/dashboard-client";
import { PsychologistDashboard } from "@/components/dashboard-psychologist";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  const user = await requireUser("/dashboard");
  if (user.role === "admin") redirect("/admin");
  return user.role === "psikolog" ? <PsychologistDashboard user={user} /> : <ClientDashboard user={user} />;
}
