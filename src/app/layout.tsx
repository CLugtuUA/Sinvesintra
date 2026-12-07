import type { Metadata } from "next";
import { Cormorant_Garamond, JetBrains_Mono, Newsreader } from "next/font/google";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { AppearanceProvider } from "@/components/appearance/AppearanceProvider";
import { AtelierCustomizerDrawer } from "@/components/appearance/AtelierCustomizerDrawer";
import { ViewerSessionProvider } from "@/components/auth/ViewerSessionProvider";
import { ChromeFrame } from "@/components/layout/ChromeFrame";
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

export const metadata: Metadata = {
  title: {
    default: "Analytical Musings of Sinvesintra",
    template: "%s — Analytical Musings of Sinvesintra",
  },
  description:
    "An independent intellectual publishing platform for philosophy, psychology, metaphysics, esoteric studies, interdisciplinary research, and visual exploration.",
};

/**
 * Synchronous pre-paint script to prevent hydration flash when visitors
 * switch between Academic / Esoteric environments or customize palette tokens.
 */
const THEME_INIT_SCRIPT = `
(function() {
  try {
    var raw = localStorage.getItem('${APPEARANCE_STORAGE_KEY}');
    if (!raw) return;
    var parsed = JSON.parse(raw);
    var env = parsed && parsed.environment === 'esoteric' ? 'esoteric' : 'academic';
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
    var overrides = (parsed && parsed.overrides && typeof parsed.overrides === 'object') ? parsed.overrides : {};
    Object.keys(map).forEach(function(k) {
      var val = overrides[k] || base[k];
      if (val) root.style.setProperty(map[k], val);
    });
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authCtx = await getAuthSessionContext().catch(() => ({
    user: null,
    isAdmin: false,
  }));

  return (
    <html
      lang="en"
      data-environment="academic"
      suppressHydrationWarning
      className={`${cormorant.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-ground text-ink antialiased">
        <ViewerSessionProvider
          value={{ isSignedIn: Boolean(authCtx.user), isAdmin: authCtx.isAdmin }}
        >
          <AppearanceProvider>
            <AnalyticsTracker />
            <ChromeFrame>{children}</ChromeFrame>
            <AtelierCustomizerDrawer />
          </AppearanceProvider>
        </ViewerSessionProvider>
      </body>
    </html>
  );
}

