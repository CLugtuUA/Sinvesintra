import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const subscribeSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address.").max(254),
  source: z.string().trim().max(60).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const source = parsed.data.source ?? "newsletter_page";

  const admin = createSupabaseAdminClient();
  const client = admin ?? (await createSupabaseServerClient());
  if (!client) {
    return NextResponse.json(
      { error: "Subscription service is not configured." },
      { status: 503 }
    );
  }

  const { error } = admin
    ? await admin
        .from("newsletter_subscribers")
        .upsert(
          { email, status: "subscribed", source },
          { onConflict: "email" }
        )
    : await client
        .from("newsletter_subscribers")
        .insert({ email, status: "subscribed", source });

  if (error) {
    // Handle duplicate email gracefully if using anon insert
    if (error.code === "23505") {
      return NextResponse.json({
        ok: true,
        message: "This address is already registered for archival dispatches.",
      });
    }
    return NextResponse.json(
      { error: "Unable to record subscription at this time." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Subscribed to Analytical Musings of Sinvesintra dispatches.",
  });
}
