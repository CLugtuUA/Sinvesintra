import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImmersiveReader } from "@/components/publications/ImmersiveReader";
import { getPublicationDetailBySlug } from "@/lib/editorial/queries";
import { getAuthSessionContext } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function ImmersiveReaderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [detail, authCtx] = await Promise.all([
    getPublicationDetailBySlug(slug),
    getAuthSessionContext(),
  ]);

  if (!detail) {
    notFound();
  }

  if (!detail.hasAccess) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-8">
        <div className="archival-frame p-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Access Restricted
          </p>
          <h1 className="mt-3 font-display text-3xl font-medium text-ink">
            {detail.publication.title}
          </h1>
          <p className="mt-4 font-serif text-base text-ink-secondary">
            Authentication or edition entitlement is required before entering the
            immersive reading chamber.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <Link
              href={`/publications/${slug}`}
              className="border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-accent"
            >
              Return to Folio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ImmersiveReader
      publicationId={detail.publication.id}
      slug={detail.publication.slug}
      title={detail.publication.title}
      subtitle={detail.publication.subtitle}
      typeName={detail.publicationType?.name ?? null}
      readingTimeMinutes={detail.publication.reading_time_minutes}
      markdown={detail.publication.content_markdown}
      footnotes={detail.publication.footnotes}
      bibliography={detail.publication.bibliography}
      isBookmarked={detail.isBookmarked}
      isSignedIn={Boolean(authCtx.user)}
    />
  );
}
