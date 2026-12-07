import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { BookstoreManager } from "@/components/admin/BookstoreManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BookstoreProduct, Collection, Publication } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminBookstorePage() {
  const supabase = await createSupabaseServerClient();

  let products: BookstoreProduct[] = [];
  let orders: Array<{
    id: string;
    customer_email: string;
    paypal_order_id: string | null;
    paymongo_payment_id: string | null;
    paymongo_checkout_session_id: string | null;
    amount_total_cents: number;
    currency: string;
    status: string;
    created_at: string;
  }> = [];
  let publications: Array<Pick<Publication, "id" | "title">> = [];
  let collections: Array<Pick<Collection, "id" | "title">> = [];

  if (supabase) {
    const [prodsRes, ordersRes, pubsRes, colsRes] = await Promise.all([
      supabase
        .from("bookstore_products")
        .select("*")
        .order("updated_at", { ascending: false }),
      supabase
        .from("orders")
        .select(
          "id, customer_email, paypal_order_id, paymongo_payment_id, paymongo_checkout_session_id, amount_total_cents, currency, status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("publications").select("id, title").order("title"),
      supabase.from("collections").select("id, title").order("title"),
    ]);

    products = (prodsRes.data as BookstoreProduct[] | null) ?? [];
    orders = (ordersRes.data as typeof orders | null) ?? [];
    publications = (pubsRes.data as Array<Pick<Publication, "id" | "title">> | null) ?? [];
    collections = (colsRes.data as Array<Pick<Collection, "id" | "title">> | null) ?? [];
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Commerce · Digital Bookstore"
        title="Editions, Pricing &amp; Payment Ledger"
        description="Manage digital editions, pricing, private downloadable files in digital-editions storage, and inspect payment settlements."
      />
      <BookstoreManager
        initialProducts={products}
        initialOrders={orders}
        publications={publications}
        collections={collections}
      />
    </div>
  );
}
