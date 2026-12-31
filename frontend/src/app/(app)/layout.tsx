"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { useAuth } from "@/providers/auth";
import { FarmDataProvider } from "@/providers/farm-data";

export default function SignedInLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  if (!user) return null;
  return (
    <FarmDataProvider>
      <AppShell>{children}</AppShell>
    </FarmDataProvider>
  );
}
