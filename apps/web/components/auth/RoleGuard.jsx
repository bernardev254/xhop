"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { Spinner } from "@/components/ui";
import { homeForRole, useAuth } from "./AuthProvider";

export default function RoleGuard({ roles, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    if (!roles.includes(user.role)) {
      router.replace(homeForRole(user.role));
    }
  }, [loading, user, roles, router, pathname]);

  if (loading || !user || !roles.includes(user.role)) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <div className="flex flex-col items-center gap-5">
          <Logo />
          <Spinner className="h-5 w-5 text-ink-muted" />
        </div>
      </div>
    );
  }

  return children;
}
