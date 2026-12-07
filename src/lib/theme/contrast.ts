/**
 * Computes WCAG 2.1 relative luminance and contrast ratio between two hex colors.
 */

function hexToRgb(hex: string): [number, number, number] | null {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }
  const intVal = Number.parseInt(normalized, 16);
  return [(intVal >> 16) & 255, (intVal >> 8) & 255, intVal & 255];
}

function channelLuminance(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(channelLuminance);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number | null {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function formatContrastGrade(ratio: number | null): {
  ratioLabel: string;
  grade: "AAA" | "AA" | "Low" | "—";
} {
  if (ratio === null) return { ratioLabel: "—", grade: "—" };
  const ratioLabel = `${ratio.toFixed(2)}:1`;
  if (ratio >= 7) return { ratioLabel, grade: "AAA" };
  if (ratio >= 4.5) return { ratioLabel, grade: "AA" };
  return { ratioLabel, grade: "Low" };
}

