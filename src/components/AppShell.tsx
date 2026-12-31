"use client";

import { usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = pathname !== "/" && pathname !== "/auth";

  return (
    <>
      {showNav && <Navigation />}
      {children}
    </>
  );
}
