import type { MetadataRoute } from "next";
import {
  getInstagramHighlights,
  getInstagramPosts,
  getMemberProfile,
  getTikTokPosts,
  getTweets,
  getUserData,
  getXiaohongshuArchive,
} from "@/lib/api";
import { getArchiveDateBounds } from "@/lib/archive-filters";
import { getAllMembers, type Member } from "@/lib/members";
import { getArchivePath, SITE_ORIGIN } from "@/lib/site";

function latestPostDate(posts: readonly { date?: string }[]) {
  return getArchiveDateBounds(posts, (post) => typeof post.date === "string" ? post.date : "").maxDate;
}

function entry(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(path, SITE_ORIGIN).href,
    ...(lastModified && { lastModified }),
  };
}

async function memberEntries({ slug, accounts }: Member): Promise<MetadataRoute.Sitemap> {
  const [profile, tweets, instagramPosts, highlights, tiktokUser, tiktokPosts, xiaohongshu] = await Promise.all([
    getMemberProfile(slug),
    accounts.twitter ? getTweets(slug) : [],
    accounts.instagram ? getInstagramPosts(slug) : [],
    accounts.instagram ? getInstagramHighlights(slug) : [],
    accounts.tiktok ? getUserData(slug, "tiktok") : null,
    accounts.tiktok ? getTikTokPosts(slug) : [],
    getXiaohongshuArchive(slug),
  ]);

  const archives: MetadataRoute.Sitemap = [];
  const instagramItems = [...instagramPosts, ...highlights.flatMap((highlight) => highlight.items)];

  // The X media tab draws from the same tweets as the primary archive.
  if (tweets.length) archives.push(entry(getArchivePath(slug, "twitter"), latestPostDate(tweets.filter((tweet) => !tweet.is_rt))));
  if (instagramItems.length) archives.push(entry(getArchivePath(slug, "instagram"), latestPostDate(instagramItems)));
  if (tiktokUser && tiktokPosts.length) archives.push(entry(getArchivePath(slug, "tiktok"), latestPostDate(tiktokPosts)));
  if (xiaohongshu) archives.push(entry(getArchivePath(slug, "xiaohongshu"), latestPostDate(xiaohongshu.posts)));

  if (profile) {
    const latestDate = archives.reduce<string | undefined>((latest, { lastModified }) => (
      typeof lastModified === "string" && (!latest || lastModified > latest) ? lastModified : latest
    ), undefined);
    archives.unshift(entry(`/${slug}`, latestDate));
  }

  return archives;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await Promise.all(getAllMembers().map(memberEntries));
  return [entry("/"), ...entries.flat()];
}
