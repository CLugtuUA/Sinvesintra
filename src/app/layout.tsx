import type { Metadata } from "next";
import { Cormorant_Garamond, JetBrains_Mono, Newsreader } from "next/font/google";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { AppearanceProvider } from "@/components/appearance/AppearanceProvider";
import { AtelierCustomizerDrawer } from "@/components/appearance/AtelierCustomizerDrawer";
import { ViewerSessionProvider } from "@/components/auth/ViewerSessionProvider";
import { ChromeFrame } from "@/components/layout/ChromeFrame";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { getAuthSessionContext } from "@/lib/supabase/auth";
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_THEME_BY_ENVIRONMENT,
  LEGACY_THEME_ID_MAP,
  THEME_PRESETS,
  TOKEN_CSS_VAR_MAP,
} from "@/lib/theme/tokens";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getCachedSiteConfig();
  const title = siteConfig.copy.masthead_title;
  return {
    title: {
      default: title,
      template: `%s — ${title}`,
    },
    description: siteConfig.copy.colophon_description,
  };
}

function buildThemeInitScript(
  defaultEnv: "academic" | "esoteric",
  defaultTheme: keyof typeof THEME_PRESETS,
  defaultTokens: Record<string, string>
) {
  const safeTokens = JSON.stringify(defaultTokens);
  const presets = JSON.stringify(
    Object.fromEntries(
      Object.entries(THEME_PRESETS).map(([id, preset]) => [id, preset.tokens])
    )
  );
  const tokenMap = JSON.stringify(TOKEN_CSS_VAR_MAP);
  const legacyThemeMap = JSON.stringify(LEGACY_THEME_ID_MAP);
  const legacyDefaultTheme = DEFAULT_THEME_BY_ENVIRONMENT;
  return `
(function() {
  try {
    var raw = localStorage.getItem('${APPEARANCE_STORAGE_KEY}');
    var parsed = raw ? JSON.parse(raw) : null;
    var env = parsed && (parsed.environment === 'esoteric' || parsed.environment === 'academic')
      ? parsed.environment
      : '${defaultEnv}';
    var presets = ${presets};
    var map = ${tokenMap};
    var legacyThemeMap = ${legacyThemeMap};
    var legacyDefaultTheme = ${JSON.stringify(legacyDefaultTheme)};
    var requestedTheme = parsed && parsed.theme;
    var fallbackTheme = parsed && parsed.environment === 'esoteric'
      ? legacyDefaultTheme.esoteric
      : (parsed && parsed.environment === 'academic' ? legacyDefaultTheme.academic : '${defaultTheme}');
    var theme = requestedTheme && Object.prototype.hasOwnProperty.call(presets, requestedTheme)
      ? requestedTheme
      : (requestedTheme && Object.prototype.hasOwnProperty.call(legacyThemeMap, requestedTheme)
        ? legacyThemeMap[requestedTheme]
        : fallbackTheme);
    var root = document.documentElement;
    root.dataset.environment = env;
    root.dataset.theme = theme;
    var base = presets[theme];
    var dbDefaults = ${safeTokens};
    var overrides = (parsed && parsed.overrides && typeof parsed.overrides === 'object') ? parsed.overrides : {};
    Object.keys(map).forEach(function(k) {
      var val = overrides[k] || ((!parsed || !parsed.environment) ? dbDefaults[k] : null) || base[k];
      if (val) root.style.setProperty(map[k], val);
    });
  } catch (e) {}
})();
`;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [authCtx, siteConfig] = await Promise.all([
    getAuthSessionContext({ skipIfNoCookie: true }).catch(() => ({
      user: null,
      isAdmin: false,
    })),
    getCachedSiteConfig(),
  ]);

  const themeScript = buildThemeInitScript(
    siteConfig.defaultEnvironment,
    siteConfig.defaultTheme,
    siteConfig.defaultTokens
  );

  return (
    <html
      lang="en"
      data-environment={siteConfig.defaultEnvironment}
      data-theme={siteConfig.defaultTheme}
      suppressHydrationWarning
      className={`${cormorant.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col bg-ground text-ink antialiased">
        <ViewerSessionProvider
          value={{ isSignedIn: Boolean(authCtx.user), isAdmin: authCtx.isAdmin }}
        >
          <AppearanceProvider
            defaultEnvironment={siteConfig.defaultEnvironment}
            defaultTheme={siteConfig.defaultTheme}
            defaultTokens={siteConfig.defaultTokens}
          >
            <AnalyticsTracker />
            <ChromeFrame
              copy={siteConfig.copy}
              showSupportFooterLink={
                siteConfig.sections.showSupportSection &&
                siteConfig.sections.showSupportFooterLink
              }
            >
              {children}
            </ChromeFrame>
            <AtelierCustomizerDrawer />
          </AppearanceProvider>
        </ViewerSessionProvider>
      </body>
    </html>
  );
}
