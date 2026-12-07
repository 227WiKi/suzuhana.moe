import type { ArchivePlatform } from "@/lib/api";

export const SITE_ORIGIN = "https://suzuhana.moe";

export function getArchivePath(slug: string, platform: ArchivePlatform) {
  return `/${slug}/${platform === "twitter" ? "tweets" : platform}`;
}
