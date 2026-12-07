import React from "react";
import { AdminSectionHeader } from "@/components/admin/AdminSectionHeader";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatPriceCents } from "@/lib/utils/currency";

export const dynamic = "force-dynamic";

interface EventRow {
  id: string;
  event_type: string;
  path: string;
  environment_mode: string | null;
  created_at: string;
}

export default async function AdminAnalyticsPage() {
  const supabase = await createSupabaseServerClient();

  let events: EventRow[] = [];
  let paidOrdersCount = 0;
  let paidRevenueCents = 0;

  if (supabase) {
    const [eventsRes, ordersRes] = await Promise.all([
      supabase
        .from("analytics_events")
        .select("id, event_type, path, environment_mode, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("orders")
        .select("amount_total_cents, status")
        .eq("status", "paid"),
    ]);

    events = (eventsRes.data as EventRow[] | null) ?? [];
    const paidOrders = ordersRes.data ?? [];
    paidOrdersCount = paidOrders.length;
    paidRevenueCents = paidOrders.reduce(
      (sum, row) => sum + (row.amount_total_cents ?? 0),
      0
    );
  }

  const academicCount = events.filter((e) => e.environment_mode === "academic").length;
  const esotericCount = events.filter((e) => e.environment_mode === "esoteric").length;
  const immersiveCount = events.filter(
    (e) => e.event_type === "immersive_reader"
  ).length;
  const spatialCount = events.filter((e) => e.event_type === "experience_3d").length;

  const pathCounts = new Map<string, number>();
  for (const e of events) {
    pathCounts.set(e.path, (pathCounts.get(e.path) ?? 0) + 1);
  }
  const topPaths = Array.from(pathCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        code="Telemetry · Analytics"
        title="First-Party Reader Analytics"
        description="Privacy-respecting telemetry summarizing readership paths, Academic vs. Esoteric atmosphere preferences, 3D chamber visits, and PayPal bookstore settlements."
      />

      <div className="grid grid-cols-2 border-t border-l border-rule sm:grid-cols-3 lg:grid-cols-6">
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Recorded Events
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{events.length}</p>
        </div>
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Academic Views
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{academicCount}</p>
        </div>
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Esoteric Views
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{esotericCount}</p>
        </div>
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Immersive Reads
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{immersiveCount}</p>
        </div>
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            3D Exhibition Visits
          </p>
          <p className="mt-2 font-display text-3xl text-ink">{spatialCount}</p>
        </div>
        <div className="border-r border-b border-rule bg-elevated p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            Paid Orders ({paidOrdersCount})
          </p>
          <p className="mt-2 font-display text-3xl text-ink">
            {formatPriceCents(paidRevenueCents, "USD")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="archival-frame p-6 lg:col-span-6">
          <h2 className="font-display text-2xl font-medium text-ink">
            Most Visited Routes
          </h2>
          {topPaths.length === 0 ? (
            <p className="mt-4 font-serif text-sm text-ink-muted">
              No reader telemetry recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-rule-subtle font-mono text-xs">
              {topPaths.map(([path, count]) => (
                <li key={path} className="flex justify-between py-2.5">
                  <span className="text-ink">{path}</span>
                  <span className="text-ornament">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="archival-frame p-6 lg:col-span-6">
          <h2 className="font-display text-2xl font-medium text-ink">
            Recent Events
          </h2>
          {events.length === 0 ? (
            <p className="mt-4 font-serif text-sm text-ink-muted">
              No events logged yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-rule-subtle font-mono text-xs">
              {events.slice(0, 12).map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="text-ink">
                    {ev.event_type} · {ev.path}
                  </span>
                  <span className="text-[10px] uppercase text-ink-muted">
                    {ev.environment_mode ?? "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
