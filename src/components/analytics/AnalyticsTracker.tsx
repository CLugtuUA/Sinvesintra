"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAppearance } from "@/components/appearance/AppearanceProvider";

function getSessionHash(): string {
  try {
    const key = "sinvesintra.session.v1";
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing = Math.random().toString(36).slice(2, 14);
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return "ephemeral";
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const { state } = useAppearance();
  const lastEnvRef = useRef(state.environment);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const eventType = pathname.endsWith("/read")
      ? "immersive_reader"
      : pathname === "/experience"
        ? "experience_3d"
        : pathname.startsWith("/publications/")
          ? "publication_read"
          : "page_view";

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type: eventType,
        path: pathname,
        environment_mode: state.environment,
        session_hash: getSessionHash(),
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, state.environment]);

  useEffect(() => {
    if (lastEnvRef.current === state.environment) return;
    lastEnvRef.current = state.environment;
    if (!pathname || pathname.startsWith("/admin")) return;

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_type: "environment_switch",
        path: pathname,
        environment_mode: state.environment,
        session_hash: getSessionHash(),
      }),
      keepalive: true,
    }).catch(() => {});
  }, [state.environment, pathname]);

  return null;
}
