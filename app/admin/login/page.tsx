import type { Metadata } from "next";
import { LoginFlow } from "@/components/admin/login-flow";

export const metadata: Metadata = { title: "Giriş" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const sp = await searchParams;
  return <LoginFlow forbidden={sp.xeta === "icaze"} setup={sp.setup === "1"} />;
}
