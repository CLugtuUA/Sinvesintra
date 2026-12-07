"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ColophonFooter } from "@/components/layout/ColophonFooter";
import { Masthead } from "@/components/layout/Masthead";
import type { SiteCopyConfig } from "@/lib/editorial/site-config";

export function ChromeFrame({
  copy,
  showSupportFooterLink,
  children,
}: {
  copy: SiteCopyConfig;
  showSupportFooterLink: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isImmersiveReader =
    pathname.startsWith("/publications/") && pathname.endsWith("/read");

  if (isImmersiveReader) {
    return <main className="immersive-main flex-1">{children}</main>;
  }

  return (
    <>
      <Masthead copy={copy} />
      <main className="flex-1">{children}</main>
      <ColophonFooter copy={copy} showSupportLink={showSupportFooterLink} />
    </>
  );
}
