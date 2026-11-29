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

export default function PaymentPage() {
  return (
    <CheckoutLayout>
      <Suspense fallback={<CheckoutFallback />}>
        <Checkout />
      </Suspense>
    </CheckoutLayout>
  );
}
