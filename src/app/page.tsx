import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { OrnamentRule } from "@/components/layout/OrnamentRule";
import { ReaderFeedbackSection } from "@/components/feedback/ReaderFeedbackSection";
import { DonationWidget } from "@/components/donations/DonationWidget";
import { PublicationEntryRow } from "@/components/publications/PublicationEntryRow";
import { NewsletterSignupForm } from "@/components/newsletter/NewsletterSignupForm";
import { ExhibitionModelCanvas } from "@/components/three/ExhibitionModelCanvas";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { formatPriceCents } from "@/lib/utils/currency";
import { getPublishedPublications } from "@/lib/editorial/queries";
import { getPayPalConfig } from "@/lib/paypal/server";
import { getPayMongoConfig } from "@/lib/paymongo/server";
import {
  getCachedApprovedFeedback,
  getCachedFeaturedEditions,
  getCachedHomepageCounts,
  getCachedSiteConfig,
} from "@/lib/editorial/site-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const paypalConfig = getPayPalConfig();
  const paymongoConfig = getPayMongoConfig();
  const [siteConfig, counts, recentPublications, approvedFeedback, editions] = await Promise.all([
    getCachedSiteConfig(),
    getCachedHomepageCounts(),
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
    <div className="mx-auto max-w-7xl px-4 py-3 sm:px-8 sm:py-4">
      <section className="homepage-opening" aria-labelledby="prospectus-heading">
        <div className="homepage-opening-copy">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ornament">
            {copy.prospectus_kicker}
          </p>
          <h1
            id="prospectus-heading"
            className="mt-5 max-w-4xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl"
          >
            {copy.prospectus_heading}
          </h1>
          <OrnamentRule className="my-6 max-w-sm" />
          <p className="max-w-3xl font-serif text-lg leading-relaxed text-ink-secondary sm:text-xl">
            {copy.prospectus_summary}
          </p>
          <div className="homepage-opening-actions">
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

        <aside className="homepage-index-card" aria-label="Catalog summary">
          <div className="homepage-index-card-heading">
            <span className="font-serif text-sm italic tracking-[0.08em] text-ornament">
              {copy.home_stat_publications}
            </span>
            <span className="homepage-index-card-index" aria-hidden="true">I</span>
          </div>
          <p className="homepage-index-card-total">{counts.publications}</p>
          <div className="homepage-index-card-metrics">
            <div>
              <span>{counts.collections}</span>
              <span>{copy.home_stat_collections}</span>
            </div>
            <div>
              <span>{counts.visualWorks}</span>
              <span>{copy.home_stat_visuals}</span>
            </div>
          </div>
        </aside>
      </section>

      <section className="pt-10 sm:pt-14" aria-labelledby="disciplines-home-heading">
        <div className="mb-7 max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {copy.home_categories_kicker}
          </p>
          <h2 id="disciplines-home-heading" className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
            {copy.divisions_heading}
          </h2>
          <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
            {copy.divisions_subtext}
          </p>
        </div>
        <div className="discipline-grid">
          {platformDivisions.map((division) => (
            <Link
              key={division.href}
              href={division.href}
              className="discipline-grid-item"
            >
              <span className="discipline-grid-numeral" aria-hidden="true">
                {division.numeral}
              </span>
              <h3 className="font-display text-2xl font-medium text-ink">{division.title}</h3>
              <p className="mt-3 font-serif text-sm leading-relaxed text-ink-secondary">
                {division.summary}
              </p>
              <span className="discipline-grid-link">
                {copy.home_division_action}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-dimension-section" aria-labelledby="dimension-heading">
        <div className="home-dimension-copy">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {copy.div_experience_title}
          </p>
          <h2
            id="dimension-heading"
            className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl"
          >
            II. Dimension
          </h2>
          <p className="mt-3 max-w-lg font-serif text-sm leading-relaxed text-ink-secondary">
            {copy.div_experience_summary}
          </p>
          <Link href="/experience" className="home-dimension-link">
            <span>{copy.secondary_cta_label}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="home-dimension-model">
          <ExhibitionModelCanvas kind="dimension" spin zoom={1.05} />
          <span className="home-dimension-hint">Drag to rotate</span>
        </div>
      </section>

      {/* Featured editions */}
      <section id="editions" className="scroll-mt-24 pb-10 sm:pb-14" aria-labelledby="editions-heading">
        <div className="mb-7 max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ornament">
            {copy.home_editions_kicker}
          </p>
          <h2 id="editions-heading" className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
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
          <div className="edition-empty-state">
            <div>
              <p className="font-display text-xl text-ink">{copy.home_editions_empty_heading}</p>
              <p className="mt-2 max-w-2xl font-serif text-sm leading-relaxed text-ink-secondary">
                {copy.home_editions_empty_summary}
              </p>
            </div>
            <Link href="/bookstore" className="edition-empty-state-link">
              <span>{copy.home_editions_empty_link}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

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

      <section className="border-y border-rule py-12 sm:py-16" aria-label="Newsletter registration">
        <NewsletterSignupForm />
      </section>

      <ReaderFeedbackSection
        entries={approvedFeedback}
        copy={{
          kicker: copy.home_feedback_kicker,
          heading: copy.home_feedback_heading,
          summary: copy.home_feedback_summary,
        }}
      />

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
