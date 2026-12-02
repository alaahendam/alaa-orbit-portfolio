declare module "troika-three-text" {
  export interface PreloadFontOptions {
    font?: string;
    characters?: string | string[];
    sdfGlyphSize?: number;
  }
  export function preloadFont(options: PreloadFontOptions, callback: () => void): void;
}
