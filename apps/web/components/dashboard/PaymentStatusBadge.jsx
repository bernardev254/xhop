import { Badge } from "@/components/ui";

const TONES = {
  SETTLED: "green",
  PENDING: "amber",
  PROCESSING: "blue",
  FAILED: "red",
  CANCELLED: "neutral",
  REFUNDED: "blue",
};

export default function PaymentStatusBadge({ status }) {
  return (
    <Badge tone={TONES[status] || "neutral"}>
      {String(status || "UNKNOWN")
        .toLowerCase()
        .replace(/_/g, " ")}
    </Badge>
  );
}
