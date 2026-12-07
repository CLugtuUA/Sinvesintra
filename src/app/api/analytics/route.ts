import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const analyticsEventSchema = z.object({
  event_type: z.enum([
    "page_view",
    "publication_read",
    "immersive_reader",
    "experience_3d",
    "environment_switch",
  ]),
  path: z.string().trim().min(1).max(300),
  entity_type: z.string().trim().max(60).optional(),
  entity_id: z.string().uuid().optional(),
  environment_mode: z.enum(["academic", "esoteric"]).optional(),
  session_hash: z.string().trim().max(64).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const client = admin ?? (await createSupabaseServerClient());
  if (!client) {
    return NextResponse.json({ ok: false }, { status: 202 });
  }

  await client.from("analytics_events").insert({
    event_type: parsed.data.event_type,
    path: parsed.data.path,
    entity_type: parsed.data.entity_type ?? null,
    entity_id: parsed.data.entity_id ?? null,
    environment_mode: parsed.data.environment_mode ?? null,
    session_hash: parsed.data.session_hash ?? null,
    metadata: parsed.data.metadata ?? {},
  });

  return NextResponse.json({ ok: true });
}
