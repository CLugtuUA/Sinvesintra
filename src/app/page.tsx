import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { ReaderFeedbackSection } from "@/components/feedback/ReaderFeedbackSection";
import { DonationWidget } from "@/components/donations/DonationWidget";
import { DivisionAtlas } from "@/components/home/DivisionAtlas";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { getPayPalConfig } from "@/lib/paypal/server";
import { getPayMongoConfig } from "@/lib/paymongo/server";
import {
  getCachedApprovedFeedback,
  getCachedCategories,
  getCachedFeaturedEditions,
  getCachedHomepageCounts,
  getCachedSiteConfig,
} from "@/lib/editorial/site-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const paypalConfig = getPayPalConfig();
  const paymongoConfig = getPayMongoConfig();
  const [siteConfig, counts, categories, recentPublications, approvedFeedback, editions] = await Promise.all([
    getCachedSiteConfig(),
    getCachedHomepageCounts(),
    getCachedCategories(),
    getPublishedPublications({ limit: 5 }),
    getCachedApprovedFeedback(),
    getCachedFeaturedEditions(),
  ]);

  const { copy } = siteConfig;

  const platformDivisions = [
    {
      numeral: "I",
      title: copy.div_archive_title,
      href: "/archive",
      summary: copy.div_archive_summary,
    },
    {
      numeral: "II",
      title: copy.div_collections_title,
      href: "/collections",
      summary: copy.div_collections_summary,
    },
    {
      numeral: "III",
      title: copy.div_visual_title,
      href: "/visual-archive",
      summary: copy.div_visual_summary,
    },
    {
      numeral: "IV",
      title: copy.div_experience_title,
      href: "/experience",
      summary: copy.div_experience_summary,
    },
    {
      numeral: "V",
      title: copy.div_bookstore_title,
      href: "/bookstore",
      summary: copy.div_bookstore_summary,
    },
    {
      numeral: "VI",
      title: copy.div_newsletter_title,
      href: "/newsletter",
      summary: copy.div_newsletter_summary,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      {/* Works for sale lead the page */}
      <section id="editions" className="scroll-mt-24 pb-10 sm:pb-14" aria-labelledby="editions-heading">
        <div className="mb-7 max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {copy.home_editions_kicker}
          </p>
          <h2 id="editions-heading" className="mt-2 font-display text-3xl font-medium uppercase tracking-[0.06em] text-ink sm:text-4xl">
            {copy.home_editions_heading}
          </h2>
          <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
            {copy.home_editions_summary}
          </p>
        </div>

        {editions.length > 0 ? (
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {editions.map((edition, index) => {
              const coverUrl = getPublicStorageUrl("public-media", edition.preview_image_path);
              return (
                <article key={edition.id} className="edition-feature group flex h-full flex-col border border-rule bg-surface text-center transition-colors hover:border-ornament">
                  <Link href={`/bookstore/${edition.slug}`} className="flex h-full flex-col">
                    {coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverUrl} alt={`Cover of ${edition.title}`} className="edition-feature-image aspect-[4/3] w-full border-b border-rule object-cover" />
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center border-b border-rule bg-elevated px-8">
                        <div className="max-w-xs border-y border-ornament py-5">
                          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">Edition {String(index + 1).padStart(2, "0")}</span>
                          <span className="mt-2 block font-display text-2xl text-ink">{edition.title}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-1 flex-col items-center px-6 py-6">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ornament">
                        {edition.product_type.replaceAll("_", " ")}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-medium leading-snug text-ink group-hover:text-accent">
                        {edition.title}
                      </h3>
                      <p className="mt-3 line-clamp-3 font-serif text-sm leading-relaxed text-ink-secondary">
                        {edition.description}
                      </p>
                      <div className="mt-auto pt-6">
                        <span className="block font-mono text-sm text-ink">
                          {formatPriceCents(edition.price_cents, edition.currency)}
                        </span>
                        <span className="mt-3 inline-flex items-center gap-2 border border-rule px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink transition-colors group-hover:border-accent group-hover:text-accent">
                          View Edition <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl border border-rule bg-surface px-6 py-8 text-left">
            <p className="font-display text-xl text-ink">{copy.home_editions_empty_heading}</p>
            <p className="mt-2 font-serif text-sm leading-relaxed text-ink-secondary">
              {copy.home_editions_empty_summary}
            </p>
            <Link href="/bookstore" className="mt-4 inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-accent hover:underline">
              {copy.home_editions_empty_link}
            </Link>
          </div>
        )}
      </section>

      {/* Left-aligned editorial introduction */}
      <section className="homepage-opening relative overflow-hidden border-b border-rule px-4 pb-14 pt-8 text-left sm:px-10 sm:pb-16 sm:pt-12">
        <div className="pointer-events-none absolute right-[9%] top-0 hidden h-48 w-48 rounded-full border border-rule-subtle opacity-30 sm:block" aria-hidden="true" />
        <div className="pointer-events-none absolute right-[13%] top-6 hidden h-36 w-36 rounded-full border border-rule-subtle opacity-30 sm:block" aria-hidden="true" />
        <div className="relative max-w-4xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            {copy.prospectus_kicker}
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl">
            {copy.prospectus_heading}
          </h1>
          <OrnamentRule className="my-6 max-w-xs" />
          <p className="max-w-3xl font-serif text-lg leading-relaxed text-ink-secondary sm:text-xl">
            {copy.prospectus_summary}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-start gap-3">
            <Link
              href="/archive"
              className="inline-flex items-center gap-2 border border-accent bg-accent px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-accent-contrast transition-opacity hover:opacity-90"
            >
              <span>{copy.primary_cta_label}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
            <Link
              href="/experience"
              className="inline-flex items-center gap-2 border border-rule bg-elevated px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition-colors hover:border-accent"
            >
              <span>{copy.secondary_cta_label}</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="pt-10 sm:pt-14" aria-labelledby="divisions-heading">
        <div className="mb-7 ml-auto max-w-3xl text-left sm:text-right">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {copy.divisions_kicker}
          </p>
          <h2
            id="divisions-heading"
            className="mt-1 font-display text-3xl font-medium uppercase tracking-[0.08em] text-ink"
          >
            {copy.divisions_heading}
          </h2>
          <p className="mt-3 font-serif text-sm text-ink-muted">
            {copy.divisions_subtext}
          </p>
        </div>
        <DivisionAtlas entries={platformDivisions} actionLabel={copy.home_division_action} />
      </section>

      <div className="grid grid-cols-3 border-b border-rule text-center" aria-label="Catalog summary">
        {[
          { label: copy.home_stat_publications, value: counts.publications },
          { label: copy.home_stat_collections, value: counts.collections },
          { label: copy.home_stat_visuals, value: counts.visualWorks },
        ].map((item, index) => (
          <div
            key={item.label}
            className={`border-r border-rule py-4 last:border-r-0 ${
              index === 0
                ? "text-center sm:pl-4 sm:text-left"
                : index === 2
                  ? "text-center sm:pr-4 sm:text-right"
                  : "text-center"
            }`}
          >
            <p className="font-display text-2xl text-ink">{item.value}</p>
            <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted sm:text-[10px]">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <ReaderFeedbackSection
        entries={approvedFeedback}
        copy={{
          kicker: copy.home_feedback_kicker,
          heading: copy.home_feedback_heading,
          summary: copy.home_feedback_summary,
        }}
      />

      {/* Database-Driven Categories Index (when categories exist) */}
      {categories.length > 0 && (
        <section className="border-b border-rule py-8" aria-label="Disciplines and categories">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
            {copy.home_categories_kicker}
          </p>
          <div className="flex flex-wrap justify-start gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="border border-rule bg-elevated px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-ink transition-colors hover:border-accent hover:text-accent"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Empty Archive State Notice or Recent Publications */}
      {recentPublications.length > 0 && (
        <section className="py-12 sm:py-16" aria-labelledby="recent-works-heading">
          <div className="mb-7 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
              {copy.home_recent_kicker}
            </p>
            <h2 id="recent-works-heading" className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
              {copy.home_recent_heading}
            </h2>
            <Link href="/archive" className="mt-3 inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-accent hover:underline">
              {copy.home_recent_link}
            </Link>
          </div>
          <div className="border-t border-rule">
            {recentPublications.map((pub, idx) => (
              <PublicationEntryRow key={pub.id} publication={pub} index={idx} />
            ))}
          </div>
        </section>
      )}

      {siteConfig.sections.showSupportSection && (
        <section
          id="support"
          className="scroll-mt-24 border-t border-rule py-12 sm:py-16"
          aria-labelledby="support-heading"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="text-left lg:col-span-6 lg:pt-4 lg:text-right">
              {copy.home_support_kicker && (
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
                  {copy.home_support_kicker}
                </p>
              )}
              <h2
                id="support-heading"
                className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl"
              >
                {copy.home_support_heading}
              </h2>
              {copy.home_support_summary && (
                <p className="mt-3 max-w-2xl font-serif text-sm leading-relaxed text-ink-secondary lg:ml-auto">
                  {copy.home_support_summary}
                </p>
              )}
            </div>
            <div className="lg:col-span-6">
              <div className="mt-7 lg:mt-0">
                <DonationWidget
                  paypalClientId={paypalConfig.isConfigured ? paypalConfig.clientId : ""}
                  paymongoConfigured={paymongoConfig.isCheckoutConfigured}
                  copy={copy}
                />
              </div>
            </div>
          </div>
        </section>
      )}

    </div>
  );
}
