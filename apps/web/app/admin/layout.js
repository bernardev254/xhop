import AdminShell from "@/components/dashboard/AdminShell";

export default function AdminLayout({ children }) {
  return (
    <AdminShell
      title="Admin console"
      subtitle="Onboard merchants, manage wallets, and monitor the platform."
    >
      {children}
    </AdminShell>
  );
}
