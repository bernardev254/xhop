import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";

export const metadata = {
  title: "Xhop — Stablecoin payments for local business",
  description:
    "Accept USDC, sponsor transaction fees with Soroban, and manage your business wallet on Stellar.",
};

export const viewport = {
  themeColor: "#F6F6F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
