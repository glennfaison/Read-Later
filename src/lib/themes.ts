/**
 * Curated Card Themes. A theme is only ever one of these ids; it selects styles
 * that ship with the app, so a payload can never introduce CSS or HTML.
 */
export const CARD_THEMES = [
  { id: "neutral", label: "Classic", ornament: "✦" },
  { id: "christmas", label: "Christmas", ornament: "🎄" },
  { id: "new-year", label: "New Year", ornament: "🎆" },
  { id: "valentine", label: "Valentine", ornament: "💝" },
] as const;

export type CardTheme = (typeof CARD_THEMES)[number]["id"];

export const DEFAULT_CARD_THEME: CardTheme = "neutral";

/** Missing or unrecognized values render as the neutral default. */
export function resolveCardTheme(value: unknown): CardTheme {
  return CARD_THEMES.find((theme) => theme.id === value)?.id ?? DEFAULT_CARD_THEME;
}
