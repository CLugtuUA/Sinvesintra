"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ColophonFooter } from "@/components/layout/ColophonFooter";
import { Masthead } from "@/components/layout/Masthead";

export function ChromeFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isImmersiveReader =
    pathname.startsWith("/publications/") && pathname.endsWith("/read");

  if (isImmersiveReader) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <Masthead />
      <main className="flex-1">{children}</main>
      <ColophonFooter />
    </>
  );
}
