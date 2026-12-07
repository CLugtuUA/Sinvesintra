import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();

  if (!supabase || !admin) {
    return NextResponse.json({ error: "Storage service unavailable." }, { status: 503 });
  }

  const { data: product } = await admin
    .from("bookstore_products")
    .select("id, asset_storage_path, price_cents, status, product_type")
    .eq("id", productId)
    .maybeSingle();

  if (!product || product.product_type === "video" || !product.asset_storage_path) {
    return NextResponse.json({ error: "Edition asset not found." }, { status: 404 });
  }

  let entitled = product.status === "published" && product.price_cents === 0;

  if (!entitled) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const signInUrl = new URL("/auth/sign-in", request.url);
      signInUrl.searchParams.set("next", "/bookstore");
      return NextResponse.redirect(signInUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      entitled = true;
    } else {
      const { data: entitlement } = await admin
        .from("entitlements")
        .select("id, download_count")
        .eq("product_id", product.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (entitlement) {
        entitled = true;
        await admin
          .from("entitlements")
          .update({ download_count: entitlement.download_count + 1 })
          .eq("id", entitlement.id);
      }
    }
  }

  if (!entitled) {
    return NextResponse.json(
      { error: "Entitlement required to download this edition." },
      { status: 403 }
    );
  }

  const { data: signed, error: signErr } = await admin.storage
    .from("digital-editions")
    .createSignedUrl(product.asset_storage_path, 60, { download: true });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message ?? "Unable to issue download link." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
