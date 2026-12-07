export type EnvironmentMode = "academic" | "esoteric";
export type ThemeId =
  | "visceral"
  | "ethereal"
  | "transcendent"
  | "abyss"
  | "ex-voto"
  | "phantasm"
  | "psychedelic";

export interface ThemeTokens {
  bgPrimary: string;
  bgSurface: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  accentTertiary: string;
  accentContrast: string;
  highlight: string;
  border: string;
  borderSubtle: string;
  ornament: string;
}

export interface AppearanceState {
  environment: EnvironmentMode;
  theme: ThemeId;
  overrides: Partial<ThemeTokens>;
  readerMeasure: "narrow" | "standard" | "wide";
  readerScale: "compact" | "standard" | "large";
}

export const THEME_PRESETS: Record<
  ThemeId,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  visceral: {
    label: "Visceral",
    subtitle: "Oxblood, ultramarine, cold silver, and antique gold against a near-black blue ground.",
    tokens: {
      bgPrimary: "#090811",
      bgSurface: "#130D16",
      bgElevated: "#24121D",
      textPrimary: "#F3EDE5",
      textSecondary: "#C9BBB8",
      textMuted: "#9D8F98",
      accent: "#711A31",
      accentSecondary: "#A91F3A",
      accentTertiary: "#2D48A8",
      accentContrast: "#090811",
      highlight: "#79A9D8",
      border: "#402735",
      borderSubtle: "#2A202E",
      ornament: "#C9A765",
    },
  },
  ethereal: {
    label: "Ethereal",
    subtitle: "Rosy porcelain, vivid ice blue, lavender, rose, and oxblood.",
    tokens: {
      bgPrimary: "#DDD0DF",
      bgSurface: "#B8CBD8",
      bgElevated: "#F0E7F0",
      textPrimary: "#17131B",
      textSecondary: "#443C4D",
      textMuted: "#514A59",
      accent: "#527B9A",
      accentSecondary: "#795BA4",
      accentTertiary: "#AE286F",
      accentContrast: "#F1EEE9",
      highlight: "#702038",
      border: "#5F8AA4",
      borderSubtle: "#9FB5C5",
      ornament: "#60354F",
    },
  },
  transcendent: {
    label: "Transcendent",
    subtitle: "Aubergine, violet, and ice-blue with a measured chartreuse signal.",
    tokens: {
      bgPrimary: "#0A0713",
      bgSurface: "#171020",
      bgElevated: "#261432",
      textPrimary: "#F3EDF7",
      textSecondary: "#C8B8D5",
      textMuted: "#9989A8",
      accent: "#32134D",
      accentSecondary: "#8A42BE",
      accentTertiary: "#C5E6F7",
      accentContrast: "#0A0713",
      highlight: "#EAF04B",
      border: "#49345B",
      borderSubtle: "#30243D",
      ornament: "#D5B6FF",
    },
  },
  abyss: {
    label: "Abyss",
    subtitle: "Petrol and cyan depth offset by vermilion and aged amber.",
    tokens: {
      bgPrimary: "#030B12",
      bgSurface: "#0A1922",
      bgElevated: "#103B50",
      textPrimary: "#ECF4F7",
      textSecondary: "#A7C2CE",
      textMuted: "#7896A4",
      accent: "#103B50",
      accentSecondary: "#0B90A4",
      accentTertiary: "#E4563D",
      accentContrast: "#030B12",
      highlight: "#55D8EB",
      border: "#275364",
      borderSubtle: "#1D3541",
      ornament: "#F0C478",
    },
  },
  "ex-voto": {
    label: "Ex Voto",
    subtitle: "Sculptural oxblood, antique bronze, old gold, and bone.",
    tokens: {
      bgPrimary: "#100708",
      bgSurface: "#1C0B10",
      bgElevated: "#30141B",
      textPrimary: "#E8DECB",
      textSecondary: "#C9B89E",
      textMuted: "#9B897B",
      accent: "#45101D",
      accentSecondary: "#963343",
      accentTertiary: "#AD844C",
      accentContrast: "#100708",
      highlight: "#DCC16F",
      border: "#53252D",
      borderSubtle: "#392128",
      ornament: "#9B7848",
    },
  },
  phantasm: {
    label: "Phantasm",
    subtitle: "Mulberry, magenta, frosted blue, and selective acid green.",
    tokens: {
      bgPrimary: "#09050D",
      bgSurface: "#170C1B",
      bgElevated: "#27102A",
      textPrimary: "#F3E9F2",
      textSecondary: "#C5AFC5",
      textMuted: "#947A98",
      accent: "#47103C",
      accentSecondary: "#C33899",
      accentTertiary: "#B8E5EA",
      accentContrast: "#09050D",
      highlight: "#C2E346",
      border: "#4A1A42",
      borderSubtle: "#322036",
      ornament: "#EF68D4",
    },
  },
  psychedelic: {
    label: "Psychedelic",
    subtitle: "Hot magenta, electric cyan, laser lime, ultraviolet, and vivid orange.",
    tokens: {
      bgPrimary: "#0A0417",
      bgSurface: "#170A2A",
      bgElevated: "#260D3C",
      textPrimary: "#FF4FE1",
      textSecondary: "#24E8FF",
      textMuted: "#B6FF00",
      accent: "#FF5B00",
      accentSecondary: "#8A2BFF",
      accentTertiary: "#00FFC8",
      accentContrast: "#12091C",
      highlight: "#F8FF00",
      border: "#D12EFF",
      borderSubtle: "#53236F",
      ornament: "#008CFF",
    },
  },
};

export const ENVIRONMENT_PRESETS: Record<
  EnvironmentMode,
  { label: string; subtitle: string; tokens: ThemeTokens }
> = {
  academic: {
    label: "Ethereal · Default",
    subtitle: "The default palette for the independent press.",
    tokens: THEME_PRESETS.ethereal.tokens,
  },
  esoteric: {
    label: "Transcendent · Alternate",
    subtitle: "A more atmospheric alternate palette.",
    tokens: THEME_PRESETS.transcendent.tokens,
  },
};

export const DEFAULT_THEME_BY_ENVIRONMENT: Record<EnvironmentMode, ThemeId> = {
  academic: "ethereal",
  esoteric: "transcendent",
};

export const LEGACY_THEME_ID_MAP: Record<string, ThemeId> = {
  obsidian: "visceral",
  aureate: "ex-voto",
  petrol: "abyss",
  oxblood: "ex-voto",
  malachite: "abyss",
};

export function resolveThemeId(value: unknown, fallback: ThemeId): ThemeId {
  if (typeof value !== "string") return fallback;
  if (Object.prototype.hasOwnProperty.call(THEME_PRESETS, value)) return value as ThemeId;
  return Object.prototype.hasOwnProperty.call(LEGACY_THEME_ID_MAP, value)
    ? LEGACY_THEME_ID_MAP[value]
    : fallback;
}

export const TOKEN_CSS_VAR_MAP: Record<keyof ThemeTokens, string> = {
  bgPrimary: "--color-bg-primary",
  bgSurface: "--color-bg-surface",
  bgElevated: "--color-bg-elevated",
  textPrimary: "--color-text-primary",
  textSecondary: "--color-text-secondary",
  textMuted: "--color-text-muted",
  accent: "--theme-accent-primary",
  accentSecondary: "--theme-accent-secondary",
  accentTertiary: "--theme-accent-tertiary",
  accentContrast: "--color-accent-contrast",
  highlight: "--theme-highlight",
  border: "--color-border",
  borderSubtle: "--color-border-subtle",
  ornament: "--color-ornament",
};

export interface CustomizableTokenGroup {
  id: "backgrounds" | "typography" | "accents" | "borders" | "ornaments";
  label: string;
  description: string;
  fields: Array<{
    key: keyof ThemeTokens;
    label: string;
  }>;
}

export const CUSTOMIZABLE_TOKEN_GROUPS: CustomizableTokenGroup[] = [
  {
    id: "backgrounds",
    label: "Backgrounds",
    description: "Primary folio ground, secondary surface panels, and elevated overlays.",
    fields: [
      { key: "bgPrimary", label: "Folio Ground" },
      { key: "bgSurface", label: "Archival Surface" },
      { key: "bgElevated", label: "Elevated Sheet" },
    ],
  },
  {
    id: "typography",
    label: "Typography",
    description: "Primary ink, secondary commentary, and marginalia/catalog notes.",
    fields: [
      { key: "textPrimary", label: "Primary Ink" },
      { key: "textSecondary", label: "Secondary Ink" },
      { key: "textMuted", label: "Marginalia Ink" },
    ],
  },
  {
    id: "accents",
    label: "Accents",
    description: "Rubrication markers, interactive emphasis, and contrast ink.",
    fields: [
      { key: "accent", label: "Primary Accent" },
      { key: "accentSecondary", label: "Secondary Accent" },
      { key: "accentTertiary", label: "Tertiary Accent" },
      { key: "accentContrast", label: "Accent Ink" },
      { key: "highlight", label: "Highlight" },
    ],
  },
  {
    id: "borders",
    label: "Borders",
    description: "Structural hairlines and subtle column dividers.",
    fields: [
      { key: "border", label: "Primary Rule" },
      { key: "borderSubtle", label: "Subtle Rule" },
    ],
  },
  {
    id: "ornaments",
    label: "Decorative Elements",
    description: "Fine divider details and restrained secondary color accents.",
    fields: [{ key: "ornament", label: "Secondary Accent" }],
  },
];

export const DEFAULT_APPEARANCE_STATE: AppearanceState = {
  environment: "academic",
  theme: "ethereal",
  overrides: {},
  readerMeasure: "standard",
  readerScale: "standard",
};

export const APPEARANCE_STORAGE_KEY = "sinvesintra.appearance.v1";

export function resolveThemeTokens(state: AppearanceState): ThemeTokens {
  const base = THEME_PRESETS[state.theme].tokens;
  return {
    ...base,
    ...state.overrides,
  };
}

