import Link from "next/link";
import CheckoutLayout from "@/components/checkout/CheckoutLayout";
import { Button, Card } from "@/components/ui";
import { LinkIcon } from "@/components/icons";

export default function PaymentLinkNotFound() {
  return (
    <CheckoutLayout>
      <Card className="mx-auto max-w-md text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-ink/5 text-ink-muted">
          <LinkIcon className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          Payment link not found
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          This link may have been removed, or the merchant is still setting up
          their wallet.
        </p>
        <Link href="/" className="mt-5 inline-block">
          <Button variant="secondary">Back to Xhop</Button>
        </Link>
      </Card>
    </CheckoutLayout>
  );
}
