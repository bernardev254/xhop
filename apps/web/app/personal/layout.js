import PersonalShell from "@/components/dashboard/PersonalShell";

export default function PersonalLayout({ children }) {
  return (
    <PersonalShell
      title="Personal wallet"
      subtitle="Send, receive, and track USDC with your own keys."
    >
      {children}
    </PersonalShell>
  );
}
