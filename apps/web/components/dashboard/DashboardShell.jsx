"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import { Badge, Button, cn } from "@/components/ui";
import { LogOut } from "@/components/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import RoleGuard from "@/components/auth/RoleGuard";

const ROLE_LABELS = {
  ADMIN: "Platform admin",
  MERCHANT_OWNER: "Merchant owner",
  MERCHANT_STAFF: "Merchant staff",
  PERSONAL: "Personal account",
};

export default function DashboardShell({
  role,
  title,
  subtitle,
  nav = [],
  children,
  actions,
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const roles = Array.isArray(role) ? role : [role];

  return (
    <RoleGuard roles={roles}>
      <div className="min-h-screen bg-paper">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-cream px-4 py-6 lg:flex">
          <Link href="/" className="px-2">
            <Logo />
          </Link>
          <nav className="mt-8 flex-1 space-y-1">
            {nav.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/admin" &&
                  item.href !== "/merchant" &&
                  item.href !== "/personal" &&
                  pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:bg-ink/5 hover:text-ink",
                  )}
                >
                  {Icon ? <Icon className="h-4 w-4" /> : null}
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="rounded-2xl border border-line bg-white p-3">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime/70 text-sm font-semibold text-ink">
                {(user?.name || "X").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-[11px] text-ink-muted">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 w-full justify-start"
              onClick={logout}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3 lg:hidden">
                <Link href="/">
                  <Logo showWordmark={false} />
                </Link>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{title}</p>
                </div>
              </div>
              <div className="hidden min-w-0 lg:block">
                <h1 className="truncate text-xl font-semibold tracking-tight">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="truncate text-sm text-ink-muted">{subtitle}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {actions}
                <Badge tone="lime" className="hidden sm:inline-flex">
                  {ROLE_LABELS[user?.role] || user?.role}
                </Badge>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full p-2 text-ink-muted transition hover:bg-ink/5 hover:text-ink lg:hidden"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto px-4 pb-3 lg:hidden">
              {nav.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      active
                        ? "bg-ink text-white"
                        : "bg-white text-ink-muted ring-1 ring-line",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </header>
          <main className="px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
              <div className="mb-6 hidden lg:block">
                {subtitle ? (
                  <p className="text-sm text-ink-muted">{subtitle}</p>
                ) : null}
              </div>
              {children}
            </div>
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
