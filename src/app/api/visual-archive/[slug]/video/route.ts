import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Video storage is unavailable." }, { status: 503 });
  }

  const { data: work, error: workError } = await admin
    .from("visual_works")
    .select("id, status, media_type, video_path, video_product_id")
    .eq("slug", slug)
    .maybeSingle();
  if (workError) {
    return NextResponse.json({ error: "Unable to verify film availability." }, { status: 500 });
  }
  if (
    !work ||
    work.status !== "published" ||
    work.media_type !== "video" ||
    !work.video_path ||
    !work.video_product_id
  ) {
    return NextResponse.json({ error: "Film not found." }, { status: 404 });
  }

  const { data: product, error: productError } = await admin
    .from("bookstore_products")
    .select("id, status, product_type, price_cents")
    .eq("id", work.video_product_id)
    .maybeSingle();
  if (productError) {
    return NextResponse.json({ error: "Unable to verify film access." }, { status: 500 });
  }
  if (!product || product.status !== "published" || product.product_type !== "video") {
    return NextResponse.json({ error: "Film not found." }, { status: 404 });
  }

  if (product.price_cents > 0) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to watch this film." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) {
      return NextResponse.json({ error: "Unable to verify reader access." }, { status: 500 });
    }

    if (profile?.role !== "admin") {
      const { data: entitlement, error: entitlementError } = await admin
        .from("entitlements")
        .select("id")
        .eq("product_id", product.id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (entitlementError) {
        return NextResponse.json({ error: "Unable to verify film entitlement." }, { status: 500 });
      }
      if (!entitlement) {
        return NextResponse.json({ error: "Film purchase required." }, { status: 403 });
      }
    }
  }

  const { data: signed, error: signError } = await admin.storage
    .from("visual-videos")
    .createSignedUrl(work.video_path, 3600);
  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signError?.message ?? "Unable to open film video." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl, {
    status: 307,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
