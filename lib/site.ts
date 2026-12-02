import { profile } from "@/data/profile";

/**
 * Resolves the public site URL without requiring any env variable.
 * On Vercel, VERCEL_PROJECT_PRODUCTION_URL is injected automatically.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return profile.siteUrl;
}
