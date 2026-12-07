import type { Metadata } from "next";
import { Cormorant_Garamond, JetBrains_Mono, Newsreader } from "next/font/google";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { AppearanceProvider } from "@/components/appearance/AppearanceProvider";
import { AtelierCustomizerDrawer } from "@/components/appearance/AtelierCustomizerDrawer";
import { ViewerSessionProvider } from "@/components/auth/ViewerSessionProvider";
import { ChromeFrame } from "@/components/layout/ChromeFrame";
import { getCachedSiteConfig } from "@/lib/editorial/site-config";
import { getAuthSessionContext } from "@/lib/supabase/auth";
import { APPEARANCE_STORAGE_KEY } from "@/lib/theme/tokens";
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
  defaultTokens: Record<string, string>
) {
  const safeTokens = JSON.stringify(defaultTokens);
  return `
(function() {
  try {
    var raw = localStorage.getItem('${APPEARANCE_STORAGE_KEY}');
    var parsed = raw ? JSON.parse(raw) : null;
    var env = parsed && (parsed.environment === 'esoteric' || parsed.environment === 'academic')
      ? parsed.environment
      : '${defaultEnv}';
    var presets = {
      academic: {
        bgPrimary: '#F6F3EC', bgSurface: '#EFEAE0', bgElevated: '#FAF8F3',
        textPrimary: '#1A1815', textSecondary: '#453F37', textMuted: '#6F675C',
        accent: '#7A2E22', accentContrast: '#FAF8F3',
        border: '#C9C0B0', borderSubtle: '#E2DACB', ornament: '#8A6F4D'
      },
      esoteric: {
        bgPrimary: '#0E0D0C', bgSurface: '#151311', bgElevated: '#1C1916',
        textPrimary: '#EAE2D3', textSecondary: '#B9AF9E', textMuted: '#847A6B',
        accent: '#C5A059', accentContrast: '#110F0D',
        border: '#363028', borderSubtle: '#24201B', ornament: '#9E7E45'
      }
    };
    var map = {
      bgPrimary: '--color-bg-primary', bgSurface: '--color-bg-surface',
      bgElevated: '--color-bg-elevated', textPrimary: '--color-text-primary',
      textSecondary: '--color-text-secondary', textMuted: '--color-text-muted',
      accent: '--color-accent', accentContrast: '--color-accent-contrast',
      border: '--color-border', borderSubtle: '--color-border-subtle',
      ornament: '--color-ornament'
    };
    var root = document.documentElement;
    root.dataset.environment = env;
    var base = presets[env];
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
    siteConfig.defaultTokens
  );

  return (
    <html
      lang="en"
      data-environment={siteConfig.defaultEnvironment}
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
            defaultTokens={siteConfig.defaultTokens}
          >
            <AnalyticsTracker />
            <ChromeFrame copy={siteConfig.copy}>{children}</ChromeFrame>
            <AtelierCustomizerDrawer />
          </AppearanceProvider>
        </ViewerSessionProvider>
      </body>
    </html>
  );
}
