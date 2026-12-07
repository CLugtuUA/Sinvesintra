import Link from "next/link";

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const cancelled = status === "cancelled";

  return (
    <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
        GCash checkout
      </p>
      <h1 className="mt-4 font-display text-4xl font-medium text-ink">
        {cancelled ? "Checkout not completed" : "Payment confirmation pending"}
      </h1>
      <p className="mx-auto mt-5 max-w-xl font-serif text-base leading-relaxed text-ink-secondary">
        {cancelled
          ? "No payment was confirmed. You can return to the bookstore or support page and try again."
          : "PayMongo is confirming your payment. Digital editions and donations are recorded only after the payment confirmation is verified."}
      </p>
      <div className="mt-8 flex justify-center gap-4">
        <Link
          href="/bookstore"
          className="border border-accent bg-accent px-5 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-accent-contrast"
        >
          Bookstore
        </Link>
        <Link
          href="/#support"
          className="border border-rule px-5 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink"
        >
          Support
        </Link>
      </div>
    </main>
  );
}
