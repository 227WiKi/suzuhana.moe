import "server-only";

import { cache } from "react";
import { archiveRegistry, type ArchiveJsonLoader } from "../generated/archive-registry";
import {
  applyArchiveFilters,
  DEFAULT_ARCHIVE_FILTERS,
  normalizeArchiveFilters,
  type ArchiveFilters,
} from "./archive-filters";
import { getAllMembers, getMemberBySlug } from "./members";

export type ArchivePlatform = "twitter" | "instagram" | "tiktok" | "xiaohongshu";
type LegacyArchivePlatform = "twitter" | "instagram";

export interface Media {
  type: "photo" | "video";
  url: string;
  thumbnail_url: string;
  /** Pixel size of the original, when the archive recorded it. */
  width?: number;
  height?: number;
}

export interface TweetStats {
  replies: number;
  retweets: number;
  likes: number;
}

/**
 * The original post a retweet or quote points at. `id`, `unavailable` and
 * `media` are optional so archives written before they existed still load.
 */
export interface TweetReference {
  id?: string;
  name: string;
  screen_name: string;
  avatar: string;
  text: string;
  type?: string;
  unavailable?: boolean;
  media?: Media[];
}

export interface Tweet {
  id: string;
  date: string;
  text: string;
  media: Media[];
  stats: TweetStats;
  is_rt: boolean;
  is_reply?: boolean;
  reply_to_id?: string;
  reply_to_user_id?: string;
  reply_to_screen_name?: string;
  conversation_id?: string;
  rt_info?: TweetReference | null;
  /** A quote nested inside a plain retweet: the retweeted post quoted this one. */
  quoted_info?: TweetReference | null;
  /**
   * The member's own replies under this post, oldest first, shown as one
   * thread. Only set on the tweet pages; `getTweets` stays a flat list.
   */
  threadReplies?: Tweet[];
}

export interface TimelineEvent {
  date: string;
  title: string;
  description?: string;
  type?: "milestone" | "release" | "graduation" | "sns" | "default";
}

export interface ProfileData {
  name: string;
  color: string;
  status: string;
  character: string;
  birthday: string;
  birthplace: string;
  blood_type: string;
  height: string;
  message: string;
  assets: {
    formula: string;
    signature: string;
    type?: "vertical" | "horizontal";
  };
}

export interface InstagramMediaItem {
  type: "image" | "video";
  url: string;
  poster?: string;
}

export interface InstagramPost {
  id: string;
  date: string;
  text: string;
  images: string[];
  media?: InstagramMediaItem[];
  in_grid?: boolean;
  is_reel?: boolean;
  /** The photo itself has a white frame, which cropped thumbnails zoom past. */
  framed?: boolean;
}

export interface InstagramHighlightItem extends InstagramMediaItem {
  id: string;
  date: string;
}

export interface InstagramHighlight {
  id: string;
  title: string;
  cover_url?: string;
  updated_at?: string;
  items: InstagramHighlightItem[];
}

export interface TikTokMention {
  start: number;
  end: number;
  text: string;
  handle?: string;
  user_id?: string;
}

export interface TikTokPost {
  id: string;
  type: "video" | "slideshow";
  is_pinned: boolean;
  date: string;
  text: string;
  mentions?: TikTokMention[];
  video_url?: string;
  poster_url?: string;
  images?: string[];
  audio_url?: string;
  duration?: number;
  width?: number;
  height?: number;
  music?: { title: string; author: string };
  stats?: { views?: number; likes?: number; comments?: number; shares?: number };
}

export interface TikTokUser {
  name: string;
  screen_name: string;
  avatar: string;
  bio: string;
  verified: boolean;
}

export interface XiaohongshuUser {
  name: string;
  screen_name: string;
  avatar: string;
  bio: string;
  verified: boolean;
  ip_location?: string;
}

export type XiaohongshuMedia = {
  url: string;
  width?: number;
  height?: number;
} & ({ type: "image" } | { type: "video" | "live"; poster: string });

export interface XiaohongshuPost {
  id: string;
  date: string;
  type: "normal" | "video";
  title: string;
  text: string;
  images: string[];
  media: XiaohongshuMedia[];
  tags: string[];
  stats?: { likes?: number; comments?: number; shares?: number; collects?: number };
}

export interface ArchiveUser {
  slug: string;
  name: string;
  nickname: string;
  avatar: string;
  banner: string | null;
  bio: string;
  screen_name: string;
  stats: {
    tweets: number;
    following: number;
    followers: number;
  };
}

export interface ArchiveUserSummary {
  slug: string;
  name: string;
  screen_name: string;
  avatar: string;
  bio: string;
  accounts: ReturnType<typeof getAllMembers>[number]["accounts"] & { xiaohongshu?: string };
}

export interface MediaArchiveItem {
  media: Media;
  tweet: Tweet;
}

export interface ArchivePage<T> {
  items: T[];
  total: number;
  nextOffset: number | null;
  startOffset?: number;
  previousOffset?: number | null;
  targetId?: string;
}

export interface TweetCalendarData {
  start: string;
  end: string;
  availableDates: string[];
}

interface PlatformUser {
  name?: string;
  avatar?: string;
  profile_image_url_https?: string;
  profile_pic_url?: string;
  banner?: string;
  profile_banner_url?: string;
  bio?: string;
  description?: string;
  screen_name?: string;
  stats?: {
    tweets?: number;
    posts?: number;
    videos?: number;
    statuses_count?: number;
    following?: number;
    followers?: number;
  };
}

interface ArchiveMeta {
  count: number;
}

interface RawMediaEntity {
  type?: string;
  media_url_https?: string;
  video_info?: { variants?: Array<{ url?: string }> };
  original_info?: { width?: number; height?: number };
}

type RawMediaList = string[] | Media[];

interface RawTweetReference extends Omit<TweetReference, "media"> {
  media?: RawMediaList;
}

interface RawTweet extends Omit<Tweet, "media" | "rt_info" | "quoted_info"> {
  media?: RawMediaList;
  extended_entities?: { media?: RawMediaEntity[] };
  rt_info?: RawTweetReference | null;
  quoted_info?: RawTweetReference | null;
}

interface RawMediaMapItem {
  type?: string;
  url?: string;
  thumbnail_url?: string;
  w?: number;
  h?: number;
}

function moduleValue<T>(module: { default?: T } | T): T {
  return (module as { default?: T }).default ?? (module as T);
}

async function loadJson<T>(loader: ArchiveJsonLoader): Promise<T> {
  return moduleValue<T>(await loader() as { default?: T } | T);
}

async function loadPlatformUser(slug: string, platform: LegacyArchivePlatform) {
  const loader = archiveRegistry[slug]?.[platform]?.user;
  if (!loader) throw new Error(`${platform} user data is unavailable for ${slug}`);
  return loadJson<PlatformUser>(loader);
}

async function loadArchiveMeta(slug: string, platform: ArchivePlatform) {
  const loader = archiveRegistry[slug]?.[platform]?.meta;
  return loader ? loadJson<ArchiveMeta>(loader) : null;
}

async function loadRawTweets(slug: string): Promise<RawTweet[]> {
  const loader = archiveRegistry[slug]?.twitter?.tweets;
  if (!loader) return [];
  const value = await loadJson<RawTweet[] | { tweets?: RawTweet[] }>(loader);
  if (Array.isArray(value)) return value as RawTweet[];
  return value.tweets ?? [];
}

async function loadMediaMap(slug: string): Promise<Record<string, RawMediaMapItem>> {
  const loader = archiveRegistry[slug]?.twitter?.media_map;
  return loader ? loadJson<Record<string, RawMediaMapItem>>(loader) : {};
}

const getLegacyUserData = cache(async (
  slug: string,
  platform: LegacyArchivePlatform,
): Promise<ArchiveUser | null> => {
  const member = getMemberBySlug(slug);
  if (!member) return null;

  let platformUser: PlatformUser = {};
  let meta: ArchiveMeta | null = null;
  try {
    [platformUser, meta] = await Promise.all([
      loadPlatformUser(slug, platform),
      loadArchiveMeta(slug, platform),
    ]);
  } catch {
    console.warn(`[API] User data not found for ${slug} on ${platform}`);
  }

  const fallbackCount = platformUser.stats?.tweets
    ?? platformUser.stats?.posts
    ?? platformUser.stats?.videos
    ?? platformUser.stats?.statuses_count
    ?? 0;
  const postCount = meta?.count ?? fallbackCount;

  return {
    slug: member.slug,
    name: member.name,
    nickname: platformUser.name || member.name,
    avatar: platformUser.avatar || platformUser.profile_image_url_https || platformUser.profile_pic_url || member.avatar,
    banner: platformUser.banner || platformUser.profile_banner_url || null,
    bio: platformUser.bio || platformUser.description || member.bio || "",
    screen_name: platformUser.screen_name
      || member.accounts[platform]
      || member.accounts.twitter
      || member.accounts.instagram
      || member.accounts.tiktok
      || member.slug,
    stats: {
      tweets: postCount,
      following: platformUser.stats?.following || 0,
      followers: platformUser.stats?.followers || 0,
    },
  };
});

const getTikTokUserData = cache(async (slug: string): Promise<TikTokUser | null> => {
  const loader = archiveRegistry[slug]?.tiktok?.user;
  if (!loader || !getMemberBySlug(slug)?.accounts.tiktok) return null;

  try {
    return await loadJson<TikTokUser>(loader);
  } catch {
    console.warn(`[API] User data not found for ${slug} on tiktok`);
    return null;
  }
});

export function getUserData(slug: string, platform: "tiktok"): Promise<TikTokUser | null>;
export function getUserData(slug: string, platform: "xiaohongshu"): Promise<XiaohongshuUser | null>;
export function getUserData(slug: string, platform?: LegacyArchivePlatform): Promise<ArchiveUser | null>;
export function getUserData(slug: string, platform: ArchivePlatform): Promise<ArchiveUser | TikTokUser | XiaohongshuUser | null>;
export function getUserData(slug: string, platform: ArchivePlatform = "twitter") {
  switch (platform) {
    case "tiktok": return getTikTokUserData(slug);
    case "xiaohongshu": return getXiaohongshuArchive(slug).then((archive) => archive?.user ?? null);
    default: return getLegacyUserData(slug, platform);
  }
}

/** Turns media keys into `Media` through the archive's media map; a list that is already `Media[]` passes through. */
/** Keeps a width/height pair only when both sides are usable. */
function mediaSize(width: unknown, height: unknown): Pick<Media, "width" | "height"> {
  return typeof width === "number" && typeof height === "number" && width > 0 && height > 0
    ? { width, height }
    : {};
}

function resolveMedia(keys: RawMediaList | undefined, mediaMap: Record<string, RawMediaMapItem>): Media[] {
  if (!Array.isArray(keys) || keys.length === 0) return [];
  if (typeof keys[0] !== "string") return keys as Media[];
  return (keys as string[]).flatMap((id) => {
    const item = mediaMap[id];
    if (!item?.url) return [];
    return [{
      type: item.type === "video" ? "video" as const : "photo" as const,
      url: item.url,
      thumbnail_url: item.thumbnail_url || item.url,
      ...mediaSize(item.w, item.h),
    }];
  });
}

function resolveReference(
  reference: RawTweetReference | null | undefined,
  mediaMap: Record<string, RawMediaMapItem>,
): TweetReference | null | undefined {
  if (!reference) return reference;
  const { media, ...rest } = reference;
  return media === undefined ? rest : { ...rest, media: resolveMedia(media, mediaMap) };
}

/** Full date string, then a zero-padded ID, so posts from the same second keep one fixed order. */
function tweetSortKey(tweet: Pick<Tweet, "date" | "id">) {
  return `${tweet.date || ""} ${(tweet.id || "").padStart(20, "0")}`;
}

export const getTweets = cache(async (slug: string): Promise<Tweet[]> => {
  try {
    const [rawTweets, mediaMap] = await Promise.all([loadRawTweets(slug), loadMediaMap(slug)]);
    const unique = new Map<string, Tweet>();

    for (const rawTweet of rawTweets) {
      let media: Media[] = [];
      if (Array.isArray(rawTweet.media) && typeof rawTweet.media[0] === "string") {
        media = resolveMedia(rawTweet.media, mediaMap);
      } else if (rawTweet.extended_entities?.media) {
        media = rawTweet.extended_entities.media.flatMap((item) => {
          const url = item.video_info?.variants?.[0]?.url || item.media_url_https;
          if (!url) return [];
          return [{
            type: item.type === "video" ? "video" as const : "photo" as const,
            url,
            thumbnail_url: item.media_url_https || url,
            ...mediaSize(item.original_info?.width, item.original_info?.height),
          }];
        });
      } else if (Array.isArray(rawTweet.media)) {
        media = rawTweet.media as Media[];
      }

      const { quoted_info: rawQuotedInfo, ...rawFields } = rawTweet;
      const tweet: Tweet = {
        ...rawFields,
        media,
        stats: rawTweet.stats || { replies: 0, retweets: 0, likes: 0 },
        is_rt: Boolean(rawTweet.is_rt),
        rt_info: resolveReference(rawTweet.rt_info, mediaMap),
      };
      if (rawQuotedInfo !== undefined) {
        tweet.quoted_info = resolveReference(rawQuotedInfo, mediaMap);
      }
      unique.set(rawTweet.id, tweet);
    }

    return Array.from(unique.values()).sort((a, b) => tweetSortKey(b).localeCompare(tweetSortKey(a)));
  } catch {
    console.warn(`No tweets found for ${slug}`);
    return [];
  }
});

/** A plain retweet is someone else's post; a quote tweet is the member's own. */
function isOwnPost(tweet: Tweet) {
  return !tweet.is_rt || tweet.rt_info?.type === "quote";
}

/**
 * Folds the member's replies to their own posts under the post that started
 * the chain, so A → B → C becomes A with `threadReplies` [B, C], oldest first.
 * Replies to other accounts, replies whose parent is not in the archive and
 * reply loops stay as standalone posts. Input and output keep the same order.
 */
function groupSelfReplies(tweets: Tweet[], handle: string | undefined): Tweet[] {
  const byId = new Map(tweets.map((tweet) => [tweet.id, tweet]));
  const ownHandle = handle?.toLowerCase();

  const parentOf = (tweet: Tweet) => {
    if (!tweet.is_reply || tweet.is_rt || !tweet.reply_to_id || tweet.reply_to_id === tweet.id) return undefined;
    if (ownHandle && tweet.reply_to_screen_name && tweet.reply_to_screen_name.toLowerCase() !== ownHandle) {
      return undefined;
    }
    const parent = byId.get(tweet.reply_to_id);
    return parent && isOwnPost(parent) ? parent : undefined;
  };

  const rootOf = (tweet: Tweet) => {
    const visited = new Set([tweet.id]);
    let current = tweet;
    for (let parent = parentOf(current); parent; parent = parentOf(current)) {
      if (visited.has(parent.id)) return undefined;
      visited.add(parent.id);
      current = parent;
    }
    return current === tweet ? undefined : current;
  };

  const repliesByRoot = new Map<string, Tweet[]>();
  const roots: Tweet[] = [];
  for (const tweet of tweets) {
    const root = rootOf(tweet);
    if (!root) {
      roots.push(tweet);
      continue;
    }
    const replies = repliesByRoot.get(root.id) ?? [];
    replies.push(tweet);
    repliesByRoot.set(root.id, replies);
  }
  if (repliesByRoot.size === 0) return tweets;

  return roots.map((tweet) => {
    const replies = repliesByRoot.get(tweet.id);
    if (!replies) return tweet;
    replies.sort((a, b) => tweetSortKey(a).localeCompare(tweetSortKey(b)));
    return { ...tweet, threadReplies: replies };
  });
}

/** The tweet list as shown on the tweet pages: one entry per post or self-reply thread. */
const getTweetThreads = cache(async (slug: string): Promise<Tweet[]> => (
  groupSelfReplies(await getTweets(slug), getMemberBySlug(slug)?.accounts.twitter)
));

function threadPosts(tweet: Tweet) {
  return tweet.threadReplies ? [tweet, ...tweet.threadReplies] : [tweet];
}

const getTweetPageCached = cache(async (
  slug: string,
  offset: number,
  requestedLimit: number,
  targetDate: string,
  from: string,
  to: string,
  order: ArchiveFilters["order"],
  targetPostId: string,
): Promise<ArchivePage<Tweet>> => {
  // A thread stays whole when any of its posts falls in the date range, and
  // takes the place of the post that started it.
  const inRange = (date: string) => {
    const day = date.substring(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  };
  const tweets = applyArchiveFilters(
    (await getTweetThreads(slug)).filter((tweet) => threadPosts(tweet).some((post) => inRange(post.date))),
    { from: "", to: "", order },
    (tweet) => tweet.date,
    tweetSortKey,
  );
  const limit = Math.min(Math.max(requestedLimit, 1), 5000);
  let start = Math.min(offset, tweets.length);
  let end = Math.min(start + limit, tweets.length);
  let targetId: string | undefined;

  // A reply inside a thread resolves to its thread's slot but stays the
  // scroll target, so the page opens on the reply itself.
  const postIndex = offset === 0 && targetPostId
    ? tweets.findIndex((tweet) => threadPosts(tweet).some((post) => post.id === targetPostId))
    : -1;

  if (postIndex >= 0) {
    targetId = targetPostId;
    start = postIndex;
    end = Math.min(start + limit, tweets.length);
  } else if (offset === 0 && targetDate) {
    const normalizedDate = targetDate.substring(0, 10);
    const targetIndex = tweets.findIndex((tweet) => (
      order === "asc"
        ? tweet.date.substring(0, 10) >= normalizedDate
        : tweet.date.substring(0, 10) <= normalizedDate
    ));
    if (targetIndex >= 0) {
      targetId = tweets[targetIndex].id;
      start = targetIndex;
      end = Math.min(start + limit, tweets.length);
    }
  }

  return {
    items: tweets.slice(start, end),
    total: tweets.length,
    startOffset: start,
    previousOffset: start > 0 ? Math.max(0, start - limit) : null,
    nextOffset: end < tweets.length ? end : null,
    targetId,
  };
});

export function getTweetPage(
  slug: string,
  offset = 0,
  limit = 20,
  targetDate = "",
  inputFilters: ArchiveFilters = DEFAULT_ARCHIVE_FILTERS,
  targetPostId = "",
) {
  const filters = normalizeArchiveFilters(inputFilters);
  return getTweetPageCached(
    slug,
    Math.max(offset, 0),
    limit,
    targetDate,
    filters.from,
    filters.to,
    filters.order,
    targetPostId,
  );
}

const getMediaArchive = cache(async (
  slug: string,
  from: string,
  to: string,
  order: ArchiveFilters["order"],
): Promise<MediaArchiveItem[]> => {
  const tweets = applyArchiveFilters(
    await getTweets(slug),
    { from, to, order },
    (tweet) => tweet.date,
    tweetSortKey,
  );
  return tweets.flatMap((tweet) => tweet.media.map((media) => ({ media, tweet })));
});

const getMediaPageCached = cache(async (
  slug: string,
  offset: number,
  requestedLimit: number,
  from: string,
  to: string,
  order: ArchiveFilters["order"],
): Promise<ArchivePage<MediaArchiveItem>> => {
  const media = await getMediaArchive(slug, from, to, order);
  const limit = Math.min(Math.max(requestedLimit, 1), 5000);
  const end = Math.min(offset + limit, media.length);
  return {
    items: media.slice(offset, end),
    total: media.length,
    nextOffset: end < media.length ? end : null,
  };
});

export function getMediaPage(
  slug: string,
  offset = 0,
  limit = 15,
  inputFilters: ArchiveFilters = DEFAULT_ARCHIVE_FILTERS,
) {
  const filters = normalizeArchiveFilters(inputFilters);
  return getMediaPageCached(
    slug,
    Math.max(offset, 0),
    limit,
    filters.from,
    filters.to,
    filters.order,
  );
}

export const getProfile = cache(async (slug: string): Promise<ProfileData | null> => {
  try {
    const loader = archiveRegistry[slug]?.profile;
    return loader ? loadJson<ProfileData>(loader) : null;
  } catch {
    return null;
  }
});

export const getMemberProfile = cache(async (slug: string) => {
  const member = getMemberBySlug(slug);
  if (!member) return null;

  const { twitter, instagram, tiktok } = member.accounts;
  const [xiaohongshu, profile] = await Promise.all([
    getUserData(slug, "xiaohongshu"),
    getProfile(slug),
  ]);
  const profilePlatform = twitter ? "twitter" : tiktok && !instagram ? "tiktok" : "instagram";
  const socialUser = xiaohongshu && !twitter && !instagram && !tiktok
    ? xiaohongshu
    : await getUserData(slug, profilePlatform);

  return socialUser && profile ? { member, xiaohongshu, profile, socialUser } : null;
});

export const getUsers = cache(async (): Promise<ArchiveUserSummary[]> => (
  Promise.all(getAllMembers().map(async (member) => {
    const xiaohongshu = await getUserData(member.slug, "xiaohongshu");
    return {
      slug: member.slug,
      name: member.name,
      screen_name: member.accounts.twitter
        || member.accounts.instagram
        || member.accounts.tiktok
        || member.slug,
      avatar: member.avatar,
      bio: member.bio || "",
      accounts: {
        ...member.accounts,
        ...(xiaohongshu && { xiaohongshu: xiaohongshu.screen_name }),
      },
    };
  }))
));

export const getTimeline = cache(async (slug: string): Promise<TimelineEvent[]> => {
  try {
    const loader = archiveRegistry[slug]?.timeline;
    return loader ? loadJson<TimelineEvent[]>(loader) : [];
  } catch {
    return [];
  }
});

export const getTweetCalendarData = cache(async (slug: string): Promise<TweetCalendarData | null> => {
  const tweets = await getTweets(slug);
  const availableDates = Array.from(new Set(
    tweets
      .map((tweet) => tweet.date.substring(0, 10))
      .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)),
  )).sort();

  if (availableDates.length === 0) return null;

  return {
    start: availableDates[0],
    end: availableDates[availableDates.length - 1],
    availableDates,
  };
});

/**
 * Members who used to publish every photo with a white frame drawn into it,
 * about 2.5% on each side, and the day of the last such post.
 */
const FRAMED_UNTIL: Record<string, string> = { kanae: "2020-01-22" };

export const getInstagramPosts = cache(async (slug: string): Promise<InstagramPost[]> => {
  try {
    const loader = archiveRegistry[slug]?.instagram?.posts;
    if (!loader) return [];
    const value = await loadJson<InstagramPost[] | { posts?: InstagramPost[] }>(loader);
    const posts = Array.isArray(value) ? value : value.posts ?? [];
    const framedUntil = FRAMED_UNTIL[slug] ?? "";
    return posts
      .map((post) => post.id.slice(0, 10) <= framedUntil ? { ...post, framed: true } : post)
      .sort((a, b) => b.id.localeCompare(a.id));
  } catch {
    console.warn(`Instagram posts not found for ${slug}`);
    return [];
  }
});

export const getInstagramHighlights = cache(async (slug: string): Promise<InstagramHighlight[]> => {
  const loader = archiveRegistry[slug]?.instagram?.highlights;
  if (!loader) return [];

  try {
    const highlights = await loadJson<InstagramHighlight[]>(loader);
    return highlights.filter((highlight) => Array.isArray(highlight?.items) && highlight.items.length > 0);
  } catch {
    console.warn(`Instagram highlights could not be loaded for ${slug}`);
    return [];
  }
});

export const getTikTokPosts = cache(async (slug: string): Promise<TikTokPost[]> => {
  const archive = archiveRegistry[slug]?.tiktok;
  if (!archive?.posts || !archive.user || !getMemberBySlug(slug)?.accounts.tiktok) return [];

  try {
    return await loadJson<TikTokPost[]>(archive.posts);
  } catch {
    console.warn(`TikTok posts not found for ${slug}`);
    return [];
  }
});

export const getXiaohongshuArchive = cache(async (slug: string) => {
  const archive = archiveRegistry[slug]?.xiaohongshu;
  if (!archive?.user || !archive.posts || !getMemberBySlug(slug)) return null;

  try {
    const [user, posts, meta] = await Promise.all([
      loadJson<XiaohongshuUser>(archive.user),
      loadJson<XiaohongshuPost[]>(archive.posts),
      loadArchiveMeta(slug, "xiaohongshu"),
    ]);
    if (!user || !Array.isArray(posts) || posts.length === 0) return null;

    const mediaUrl = (url: string) => url.startsWith("./")
      ? `/archive-media/xiaohongshu/${slug}/${url.slice(2)}`
      : url;

    return {
      user: { ...user, avatar: user.avatar ? mediaUrl(user.avatar) : "" },
      count: meta?.count ?? posts.length,
      posts: posts.map((post): XiaohongshuPost => ({
        ...post,
        images: (post.images ?? []).map(mediaUrl),
        media: (post.media ?? []).map((item) => item.type === "image"
          ? { ...item, url: mediaUrl(item.url) }
          : { ...item, url: mediaUrl(item.url), poster: item.poster ? mediaUrl(item.poster) : "" }),
      })),
    };
  } catch {
    console.warn(`Xiaohongshu archive could not be loaded for ${slug}`);
    return null;
  }
});
