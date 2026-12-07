import type { EnvironmentMode } from "@/lib/theme/tokens";

export type TriadSystemId =
  | "none"
  | "harmonic"
  | "relations"
  | "hornevian"
  | "centers";

export interface TriadDefinition {
  id: string;
  label: string;
  numbers: [number, number, number];
  slot: 0 | 1 | 2;
}

export interface TriadSystem {
  id: Exclude<TriadSystemId, "none">;
  label: string;
  triads: [TriadDefinition, TriadDefinition, TriadDefinition];
}

export const TRIAD_SYSTEMS: TriadSystem[] = [
  {
    id: "harmonic",
    label: "Harmonic",
    triads: [
      { id: "harmonic-1", label: "2 · 9 · 7", numbers: [2, 9, 7], slot: 0 },
      { id: "harmonic-2", label: "8 · 6 · 4", numbers: [8, 6, 4], slot: 1 },
      { id: "harmonic-3", label: "5 · 3 · 1", numbers: [5, 3, 1], slot: 2 },
    ],
  },
  {
    id: "relations",
    label: "Object Relations",
    triads: [
      { id: "relations-1", label: "3 · 9 · 6", numbers: [3, 9, 6], slot: 0 },
      { id: "relations-2", label: "5 · 2 · 8", numbers: [5, 2, 8], slot: 1 },
      { id: "relations-3", label: "1 · 7 · 4", numbers: [1, 7, 4], slot: 2 },
    ],
  },
  {
    id: "hornevian",
    label: "Hornevian",
    triads: [
      { id: "hornevian-1", label: "8 · 3 · 7", numbers: [8, 3, 7], slot: 0 },
      { id: "hornevian-2", label: "6 · 2 · 1", numbers: [6, 2, 1], slot: 1 },
      { id: "hornevian-3", label: "9 · 5 · 4", numbers: [9, 5, 4], slot: 2 },
    ],
  },
  {
    id: "centers",
    label: "Centers of Intelligence",
    triads: [
      { id: "centers-1", label: "1 · 9 · 8", numbers: [1, 9, 8], slot: 0 },
      { id: "centers-2", label: "3 · 4 · 2", numbers: [3, 4, 2], slot: 1 },
      { id: "centers-3", label: "5 · 6 · 7", numbers: [5, 6, 7], slot: 2 },
    ],
  },
];

export function getTriadSlotColors(env: EnvironmentMode): [string, string, string] {
  return env === "esoteric"
    ? ["#D46A5A", "#C5A059", "#7FA2C9"]
    : ["#7A2E22", "#9A6B16", "#2F557F"];
}
