import MerchantShell from "@/components/dashboard/MerchantShell";

export default function MerchantLayout({ children }) {
  return (
    <MerchantShell
      title="Merchant workspace"
      subtitle="Collect USDC, manage payment links, and track settlement."
    >
      {children}
    </MerchantShell>
  );
}
