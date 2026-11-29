"use client";

import DashboardShell from "./DashboardShell";
import {
  Activity,
  BarChart,
  Receipt,
  Shield,
  Store,
} from "@/components/icons";

const NAV = [
  { href: "/admin", label: "Overview", icon: Activity },
  { href: "/admin/merchants", label: "Merchants", icon: Store },
  { href: "/admin/reports", label: "Reports", icon: BarChart },
  { href: "/admin/audit", label: "Audit log", icon: Receipt },
  { href: "/admin/settings", label: "Settings", icon: Shield },
];

export default function AdminShell({ title, subtitle, actions, children }) {
  return (
    <DashboardShell
      role="ADMIN"
      title={title}
      subtitle={subtitle}
      nav={NAV}
      actions={actions}
    >
      {children}
    </DashboardShell>
  );
}
