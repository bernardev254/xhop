"use client";

import DashboardShell from "./DashboardShell";
import {
  Activity,
  BarChart,
  LinkIcon,
  Receipt,
  Settings,
  Users,
} from "@/components/icons";

const NAV = [
  { href: "/merchant", label: "Overview", icon: Activity },
  { href: "/merchant/links", label: "Payment links", icon: LinkIcon },
  { href: "/merchant/payments", label: "Payments", icon: Receipt },
  { href: "/merchant/reports", label: "Reports", icon: BarChart },
  { href: "/merchant/team", label: "Team", icon: Users },
  { href: "/merchant/settings", label: "Settings", icon: Settings },
];

export default function MerchantShell({ title, subtitle, actions, children }) {
  return (
    <DashboardShell
      role={["MERCHANT_OWNER", "MERCHANT_STAFF"]}
      title={title}
      subtitle={subtitle}
      nav={NAV}
      actions={actions}
    >
      {children}
    </DashboardShell>
  );
}
