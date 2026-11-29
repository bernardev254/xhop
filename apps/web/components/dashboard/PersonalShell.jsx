"use client";

import DashboardShell from "./DashboardShell";
import {
  Activity,
  QrCode,
  Receipt,
  Send,
  Users,
  Wallet,
} from "@/components/icons";

const NAV = [
  { href: "/personal", label: "Overview", icon: Activity },
  { href: "/personal/send", label: "Send", icon: Send },
  { href: "/personal/receive", label: "Receive", icon: QrCode },
  { href: "/personal/activity", label: "Activity", icon: Receipt },
  { href: "/personal/contacts", label: "Contacts", icon: Users },
  { href: "/personal/wallet", label: "Wallet", icon: Wallet },
];

export default function PersonalShell({ title, subtitle, actions, children }) {
  return (
    <DashboardShell
      role="PERSONAL"
      title={title}
      subtitle={subtitle}
      nav={NAV}
      actions={actions}
    >
      {children}
    </DashboardShell>
  );
}
