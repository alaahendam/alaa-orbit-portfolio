/** Mirrors the CSS variables in app/globals.css for use inside WebGL. */
export const palette = {
  ink: "#06070a",
  ink2: "#0c0e13",
  signal: "#ff8a2a",
  burnt: "#d9481c",
  ember: "#7a1d05",
  holo: "#7cf4ff",
  holoDeep: "#0f5964",
  bone: "#e9e3d3",
  dust: "#a39c8c",
  rock: "#3b342d",
  steel: "#2a2e35",
} as const;

/**
 * troika-three-text parses fonts in a blob Web Worker, where relative URLs do
 * not resolve — so font paths must be absolute.
 */
function absolute(path: string): string {
  return typeof window === "undefined" ? path : new URL(path, window.location.origin).href;
}

export const FONT_DISPLAY = absolute("/fonts/chakra-petch-600.woff");
export const FONT_BODY = absolute("/fonts/chakra-petch-400.woff");
