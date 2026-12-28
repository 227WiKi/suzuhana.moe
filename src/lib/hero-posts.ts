import "server-only";

import {
  getInstagramPosts,
  getTikTokPosts,
  getTweets,
  getXiaohongshuArchive,
  type ArchivePlatform,
  type ArchiveUserSummary,
} from "./api";
import { getJstDateKey } from "./archive-date";
import { getXiaohongshuCover } from "./xiaohongshu";

/** Only what the homepage sentence shows; links are rebuilt from slug, platform and id. */
export interface HeroPost {
  id: string;
  slug: string;
  platform: ArchivePlatform;
  /** Day in Japan, YYYY-MM-DD. */
  date: string;
  /** Missing for text-only posts. */
  media?: { type: "photo" | "video"; count: number; thumb: string };
  extract?: HeroExtract;
  /** The photo has a white frame of its own, see InstagramPost. */
  framed?: boolean;
}

export interface HeroExtract {
  kind: "title" | "tag" | "excerpt";
  text: string;
  /** Tighter cut for phones, set only when it differs from `text`. */
  short?: string;
}

const MEDIA_POSTS_PER_SOURCE = 8;
const TEXT_POSTS_PER_SOURCE = 2;

// The CDN answers 200 with an empty file for the first picture of these posts.
// Only the ones the pool would otherwise pick are listed; HomeHero also skips
// any picture that fails to load.
const EMPTY_PICTURES = new Set([
  "1506996127845187584",
  "1623295251560693760",
  "1508070001018011650",
  "1138460790556635136",
]);

// Widths in full-width characters, the closing "…" included.
const LABEL_WIDTH = { text: 14, short: 9 };
const EXCERPT_WIDTH = { text: 13, short: 8 };

const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });

function graphemeWidth(grapheme: string) {
  return /^[\u0020-\u007e]$/.test(grapheme) ? 0.6 : 1;
}

/** Cuts between graphemes, so emoji are never split, and marks every cut with "…". */
function truncate(text: string, maxWidth: number, hasMore = false) {
  const graphemes = Array.from(segmenter.segment(text), ({ segment }) => segment);
  const width = graphemes.reduce((sum, grapheme) => sum + graphemeWidth(grapheme), 0);
  if (!hasMore && width <= maxWidth) return text;

  let kept = "";
  let used = 1;
  for (const grapheme of graphemes) {
    used += graphemeWidth(grapheme);
    if (used > maxWidth) break;
    kept += grapheme;
  }
  // No separators, dots or opening brackets right before the ellipsis.
  return `${kept.replace(/[\s、,。.・…‥『（(【｜|]+$/u, "")}…`;
}

function toExtract(
  kind: HeroExtract["kind"],
  value: string,
  limits: { text: number; short: number },
  hasMore = false,
): HeroExtract {
  const text = truncate(value, limits.text, hasMore);
  const short = truncate(value, limits.short, hasMore);
  return { kind, text, ...(short !== text && { short }) };
}

function cleanText(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/https?:\/\/[\x21-\x7e]+/g, "")
    // Invisible spacers and direction marks; U+200D stays because it joins emoji.
    .replace(/[\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, "");
}

function hasWords(text: string) {
  return (text.match(/\p{L}/gu)?.length ?? 0) >= 2;
}

const HASHTAG = /[#＃]([\p{L}\p{M}\p{N}_]+)/gu;

/** Handles lose their dots and underscores when they are used as hashtags. */
function toNameKey(name: string) {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/** Note title, else the first real hashtag, else the first line with words in it. */
function extractTopic(rawText: string, ownNames: Set<string>, title = ""): HeroExtract | undefined {
  const cleanTitle = cleanText(title).replace(/\s+/g, " ").trim();
  if (cleanTitle) return toExtract("title", cleanTitle, LABEL_WIDTH);

  const text = cleanText(rawText);
  // "麻丘真央 … 关于 麻丘真央" says nothing, so tags of the member's own name or handle are skipped.
  const tag = Array.from(text.matchAll(HASHTAG), (match) => match[1])
    .find((name) => hasWords(name) && !ownNames.has(toNameKey(name)));
  if (tag) return toExtract("tag", tag, LABEL_WIDTH);

  const lines = text
    .split("\n")
    .map((line) => line.replace(/^(?:\s*[@＠][\w.]+)+/u, "").replace(/\s+/g, " ").trim())
    .filter((line) => hasWords(line.replace(HASHTAG, "")));
  if (!lines.length) return undefined;
  // The capsule adds 「」 itself, so quotes inside become 『』.
  const excerpt = lines[0].replace(/「/g, "『").replace(/」/g, "』");
  return toExtract("excerpt", excerpt, EXCERPT_WIDTH, lines.length > 1);
}

function isImageUrl(url: string | undefined): url is string {
  return Boolean(url) && !/\.mp4($|\?)/i.test(url!);
}

/** Posts mixing photos and videos return null: one count would misdescribe them. */
function describeMedia(items: Array<{ video: boolean; thumb?: string }>): HeroPost["media"] | null {
  const [first] = items;
  if (!first) return undefined;
  if (!isImageUrl(first.thumb) || items.some((item) => item.video !== first.video)) return null;
  return { type: first.video ? "video" : "photo", count: items.length, thumb: first.thumb };
}

/** Instagram ids carry the UTC time that the `date` field drops. */
function instagramTimestamp(post: { id: string; date: string }) {
  const match = /^(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})_UTC/.exec(post.id);
  return match ? `${match[1]} ${match[2]}:${match[3]}:${match[4]} +00:00` : post.date;
}

/** Reading the topic is the slow part, so it waits until a post is considered. */
interface Candidate {
  post: HeroPost;
  getExtract: () => HeroExtract | undefined;
}

/**
 * Takes one post from each of `count` equal stretches of the timeline, so the
 * picks span the whole archive and stay the same from build to build. Within a
 * stretch it prefers a topic that no earlier pick has used.
 */
function spread(candidates: Candidate[], count: number, usedTopics: Set<string>) {
  const total = Math.min(count, candidates.length);
  return Array.from({ length: total }, (_, index): HeroPost[] => {
    const stretch = candidates.slice(
      Math.floor((index * candidates.length) / total),
      Math.floor(((index + 1) * candidates.length) / total),
    );
    let fallback: HeroPost | undefined;
    for (const { post, getExtract } of stretch) {
      if (EMPTY_PICTURES.has(post.id)) continue;
      const extract = getExtract();
      if (extract && !usedTopics.has(extract.text)) {
        usedTopics.add(extract.text);
        return [{ ...post, extract }];
      }
      // A post needs at least a picture or some words to make a sentence.
      if (post.media || extract) fallback ??= { ...post, ...(extract && { extract }) };
    }
    return fallback ? [fallback] : [];
  }).flat();
}

async function getMemberCandidates({ slug, name, accounts }: ArchiveUserSummary): Promise<Candidate[][]> {
  const { twitter, instagram, tiktok } = accounts;
  const ownNames = new Set([name, twitter, instagram, tiktok].flatMap((value) => value ? [toNameKey(value)] : []));
  const [tweets, instagramPosts, tikTokPosts, xiaohongshu] = await Promise.all([
    getTweets(slug),
    getInstagramPosts(slug),
    getTikTokPosts(slug),
    getXiaohongshuArchive(slug),
  ]);

  const toPost = (
    platform: ArchivePlatform,
    post: { id: string; date: string; text: string; title?: string; framed?: boolean },
    media: HeroPost["media"] | null,
    timestamp = post.date,
  ): Candidate[] => {
    const date = getJstDateKey(timestamp);
    // Archive pages print the stored day. Where that differs from the day in
    // Japan the sentence and the page it links to would disagree, so skip those.
    if (media === null || date !== post.date.slice(0, 10)) return [];
    return [{
      post: { id: post.id, slug, platform, date, ...(media && { media }), ...(post.framed && { framed: true }) },
      getExtract: () => extractTopic(post.text, ownNames, post.title),
    }];
  };

  return [
    tweets.flatMap((tweet) => tweet.is_rt || tweet.is_reply ? [] : toPost("twitter", tweet, describeMedia(
      tweet.media.map((item) => ({ video: item.type === "video", thumb: item.thumbnail_url || item.url })),
    ))),
    instagramPosts.flatMap((post) => post.in_grid === false ? [] : toPost("instagram", post, describeMedia(
      post.media?.map((item) => ({
        video: item.type === "video",
        thumb: item.type === "video" ? item.poster : item.url,
      })) ?? post.images.map((url) => ({ video: false, thumb: url })),
    ), instagramTimestamp(post))),
    tikTokPosts.flatMap((post) => toPost("tiktok", post, describeMedia(
      post.type === "video"
        ? [{ video: true, thumb: post.poster_url }]
        : (post.images ?? []).map((url) => ({ video: false, thumb: url })),
    ))),
    (xiaohongshu?.posts ?? []).flatMap((post) => {
      const { url } = getXiaohongshuCover(post);
      return url ? toPost("xiaohongshu", post, describeMedia([{ video: post.type === "video", thumb: url }])) : [];
    }),
  ];
}

/** A small pool, balanced over every member and platform, newest post first. */
export async function getHeroPosts(members: ArchiveUserSummary[]): Promise<HeroPost[]> {
  const sources = (await Promise.all(members.map(getMemberCandidates))).flat();
  const usedTopics = new Set<string>();
  return sources
    .flatMap((candidates) => [
      ...spread(candidates.filter(({ post }) => post.media), MEDIA_POSTS_PER_SOURCE, usedTopics),
      ...spread(candidates.filter(({ post }) => !post.media), TEXT_POSTS_PER_SOURCE, usedTopics),
    ])
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
