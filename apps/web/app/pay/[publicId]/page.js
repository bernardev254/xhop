import { notFound } from "next/navigation";
import { Suspense } from "react";
import CheckoutLayout from "@/components/checkout/CheckoutLayout";
import Checkout from "@/components/Checkout";
import { Spinner } from "@/components/ui";

function CheckoutFallback() {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <Spinner className="h-6 w-6 text-ink-muted" />
    </div>
  );
}

async function getPaymentLink(publicId) {
  const base = process.env.API_INTERNAL_URL || "http://localhost:8000";
  try {
    const response = await fetch(
      `${base}/api/public/payment-links/${encodeURIComponent(publicId)}`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export default async function PaymentLinkPage({ params }) {
  const { publicId } = await params;
  const paymentLink = await getPaymentLink(publicId);
  if (!paymentLink) notFound();

  return (
    <CheckoutLayout>
      <Suspense fallback={<CheckoutFallback />}>
        <Checkout paymentLink={paymentLink} />
      </Suspense>
    </CheckoutLayout>
  );
}
