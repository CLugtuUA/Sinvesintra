"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  APPEARANCE_STORAGE_KEY,
  type AppearanceState,
  DEFAULT_THEME_BY_ENVIRONMENT,
  DEFAULT_APPEARANCE_STATE,
  type EnvironmentMode,
  type ThemeId,
  resolveThemeTokens,
  resolveThemeId,
  type ThemeTokens,
  TOKEN_CSS_VAR_MAP,
} from "@/lib/theme/tokens";

interface AppearanceContextValue {
  state: AppearanceState;
  resolvedTokens: ThemeTokens;
  isCustomizerOpen: boolean;
  setCustomizerOpen: (open: boolean) => void;
  setEnvironment: (env: EnvironmentMode) => void;
  setTheme: (theme: ThemeId) => void;
  setTokenOverride: (key: keyof ThemeTokens, value: string) => void;
  resetOverrides: () => void;
  resetAll: () => void;
  setReaderMeasure: (measure: AppearanceState["readerMeasure"]) => void;
  setReaderScale: (scale: AppearanceState["readerScale"]) => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function applyTokensToDocument(state: AppearanceState) {
  const root = document.documentElement;
  root.dataset.environment = state.environment;
  root.dataset.theme = state.theme;
  const resolved = resolveThemeTokens(state);

  (Object.keys(TOKEN_CSS_VAR_MAP) as Array<keyof ThemeTokens>).forEach((key) => {
    const cssVar = TOKEN_CSS_VAR_MAP[key];
    root.style.setProperty(cssVar, resolved[key]);
  });
}

function readStoredAppearance(
  fallbackEnv: EnvironmentMode,
  fallbackOverrides: Partial<ThemeTokens>,
  fallbackTheme: ThemeId
): AppearanceState {
  if (typeof window === "undefined") {
    return {
      ...DEFAULT_APPEARANCE_STATE,
      environment: fallbackEnv,
      theme: fallbackTheme,
      overrides: fallbackOverrides,
    };
  }
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APPEARANCE_STATE,
        environment: fallbackEnv,
        theme: fallbackTheme,
        overrides: fallbackOverrides,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppearanceState>;
    const environment: EnvironmentMode =
      parsed.environment === "esoteric" ? "esoteric" : "academic";
    const theme: ThemeId = resolveThemeId(
      parsed.theme,
      DEFAULT_THEME_BY_ENVIRONMENT[environment]
    );
    return {
      environment,
      theme,
      overrides:
        parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
      readerMeasure:
        parsed.readerMeasure === "narrow" || parsed.readerMeasure === "wide"
          ? parsed.readerMeasure
          : "standard",
      readerScale:
        parsed.readerScale === "compact" || parsed.readerScale === "large"
          ? parsed.readerScale
          : "standard",
    };
  } catch {
    return {
      ...DEFAULT_APPEARANCE_STATE,
      environment: fallbackEnv,
      theme: fallbackTheme,
      overrides: fallbackOverrides,
    };
  }
}

export function AppearanceProvider({
  children,
  defaultEnvironment = "academic",
  defaultTheme = DEFAULT_THEME_BY_ENVIRONMENT.academic,
  defaultTokens = {},
}: {
  children: React.ReactNode;
  defaultEnvironment?: EnvironmentMode;
  defaultTheme?: ThemeId;
  defaultTokens?: Partial<ThemeTokens>;
}) {
  const [state, setState] = useState<AppearanceState>(() =>
    readStoredAppearance(defaultEnvironment, defaultTokens, defaultTheme)
  );
  const [isCustomizerOpen, setCustomizerOpen] = useState(false);

  useEffect(() => {
    applyTokensToDocument(state);
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme !== "psychedelic") {
      root.style.removeProperty("--psychedelic-scroll-hue");
      return;
    }

    let frame = 0;
    const updateScrollHue = () => {
      frame = 0;
      const maxScroll = root.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
      root.style.setProperty(
        "--psychedelic-scroll-hue",
        `${Math.round(progress * 270)}deg`
      );
    };
    const scheduleScrollHueUpdate = () => {
      if (frame === 0) frame = window.requestAnimationFrame(updateScrollHue);
    };

    updateScrollHue();
    window.addEventListener("scroll", scheduleScrollHueUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollHueUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleScrollHueUpdate);
      window.removeEventListener("resize", scheduleScrollHueUpdate);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      root.style.removeProperty("--psychedelic-scroll-hue");
    };
  }, [state.theme]);

  const setEnvironment = useCallback((environment: EnvironmentMode) => {
    setState((prev) => ({
      ...prev,
      environment,
      // Clear manual overrides when intentionally switching base environment
      overrides: {},
    }));
  }, []);

  const setTheme = useCallback((theme: ThemeId) => {
    setState((prev) => ({
      ...prev,
      theme,
      overrides: {},
    }));
  }, []);

  const setTokenOverride = useCallback((key: keyof ThemeTokens, value: string) => {
    setState((prev) => ({
      ...prev,
      overrides: {
        ...prev.overrides,
        [key]: value,
      },
    }));
  }, []);

  const resetOverrides = useCallback(() => {
    setState((prev) => ({
      ...prev,
      overrides: {},
    }));
  }, []);

  const resetAll = useCallback(() => {
    setState({
      ...DEFAULT_APPEARANCE_STATE,
      environment: defaultEnvironment,
      theme: defaultTheme,
      overrides: defaultTokens,
    });
  }, [defaultEnvironment, defaultTheme, defaultTokens]);

  const setReaderMeasure = useCallback((readerMeasure: AppearanceState["readerMeasure"]) => {
    setState((prev) => ({ ...prev, readerMeasure }));
  }, []);

  const setReaderScale = useCallback((readerScale: AppearanceState["readerScale"]) => {
    setState((prev) => ({ ...prev, readerScale }));
  }, []);

  const resolvedTokens = useMemo(() => resolveThemeTokens(state), [state]);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      state,
      resolvedTokens,
      isCustomizerOpen,
      setCustomizerOpen,
      setEnvironment,
      setTheme,
      setTokenOverride,
      resetOverrides,
      resetAll,
      setReaderMeasure,
      setReaderScale,
    }),
    [
      state,
      resolvedTokens,
      isCustomizerOpen,
      setEnvironment,
      setTheme,
      setTokenOverride,
      resetOverrides,
      resetAll,
      setReaderMeasure,
      setReaderScale,
    ]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error("useAppearance must be used inside AppearanceProvider");
  }
  return ctx;
}

