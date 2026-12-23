"use client";

import { formatArchiveDate } from "@/lib/archive-date";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { Instagram } from "lucide-react";
import type { ArchiveUser, InstagramPost, TikTokPost, TikTokUser, Tweet, XiaohongshuPost, XiaohongshuUser } from "@/lib/api";
import TikTokIcon from "./icons/TikTokIcon";
import XIcon from "./icons/XIcon";
import XiaohongshuIcon from "./icons/XiaohongshuIcon";
import TweetCard from "./TweetCard";
import InstagramPostCard from "./InstagramPostCard";
import RichText from "./RichText";

export interface FeedTweet {
  key: string;
  slug: string;
  href: string;
  tweet: Tweet;
}

export interface FeedInstagramPost {
  key: string;
  slug: string;
  href: string;
  post: InstagramPost;
}

export interface FeedTikTokPost {
  key: string;
  slug: string;
  href: string;
  post: Pick<TikTokPost, "date" | "text" | "mentions"> & { poster: string };
}

export interface FeedXiaohongshuPost {
  key: string;
  slug: string;
  href: string;
  post: Pick<XiaohongshuPost, "date" | "title" | "text"> & { poster: string };
}

export type FeedUsers = Record<string, { twitter?: ArchiveUser; instagram?: ArchiveUser; tiktok?: TikTokUser; xiaohongshu?: XiaohongshuUser }>;

type FeedItem =
  | ({ kind: "x"; user: ArchiveUser } & FeedTweet)
  | ({ kind: "instagram"; user: ArchiveUser } & FeedInstagramPost)
  | ({ kind: "tiktok"; user: TikTokUser } & FeedTikTokPost)
  | ({ kind: "xiaohongshu"; user: XiaohongshuUser } & FeedXiaohongshuPost);

interface HomePostFeedProps {
  tweets: FeedTweet[];
  posts: FeedInstagramPost[];
  tikTokPosts: FeedTikTokPost[];
  xiaohongshuPosts: FeedXiaohongshuPost[];
  users: FeedUsers;
}

interface PlacedItem {
  item: FeedItem;
  rotate: number;
}

const subscribeToHydration = () => () => undefined;
// Fixed-height frame: one card pinned top-left, the other bottom-right. On short
// screens the cards overlap more instead of pushing the hero past the fold.
const FRAME = "h-[min(36rem,calc(100svh-12rem))] min-h-[26rem]";
const sourceLabels = { x: "来自 X", instagram: "来自 Instagram", tiktok: "来自 TikTok", xiaohongshu: "来自小红书" };

function randomOf<T>(items: readonly T[]) {
  return items.length ? items[Math.floor(Math.random() * items.length)] : undefined;
}

function between(min: number, max: number) {
  return min + Math.random() * (max - min);
}

type Point = [number, number];

// Corners of a card as drawn: its layout box rotated about the centre by --r,
// the same transform CSS `rotate` applies.
function cardCorners(card: HTMLElement): Point[] {
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = card;
  const angle = (parseFloat(card.style.getPropertyValue("--r")) || 0) * Math.PI / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as Point[])
    .map(([dx, dy]) => [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]);
}

// Separating axis test for two convex quads: they overlap unless some edge
// normal separates their projections.
function cardsOverlap(a: HTMLElement, b: HTMLElement) {
  const pa = cardCorners(a);
  const pb = cardCorners(b);
  for (const poly of [pa, pb]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const axis: Point = [y1 - y2, x2 - x1];
      const project = (points: Point[]) => points.map(([px, py]) => px * axis[0] + py * axis[1]);
      const ra = project(pa);
      const rb = project(pb);
      if (Math.max(...ra) <= Math.min(...rb) || Math.max(...rb) <= Math.min(...ra)) return false;
    }
  }
  return true;
}

function pickItems({ tweets, posts, tikTokPosts, xiaohongshuPosts, users }: HomePostFeedProps): PlacedItem[] {
  const items: FeedItem[] = [];
  const media: FeedItem[] = [];
  const instagram = randomOf(posts.filter((entry) => users[entry.slug]?.instagram));
  const tiktok = randomOf(tikTokPosts.filter((entry) => users[entry.slug]?.tiktok));
  const xiaohongshu = randomOf(xiaohongshuPosts.filter((entry) => users[entry.slug]?.xiaohongshu));
  if (instagram) media.push({ kind: "instagram", user: users[instagram.slug].instagram!, ...instagram });
  if (tiktok) media.push({ kind: "tiktok", user: users[tiktok.slug].tiktok!, ...tiktok });
  if (xiaohongshu) media.push({ kind: "xiaohongshu", user: users[xiaohongshu.slug].xiaohongshu!, ...xiaohongshu });
  const mediaItem = randomOf(media);
  if (mediaItem) items.push(mediaItem);

  const usable = tweets.filter((entry) => users[entry.slug]?.twitter);
  while (items.length < 2) {
    const taken = new Set(items.map((item) => item.slug));
    const tweet = randomOf(usable.filter((entry) => !taken.has(entry.slug)))
      ?? randomOf(usable.filter((entry) => !items.some((item) => item.key === entry.key)));
    if (!tweet) break;
    items.push({ kind: "x", user: users[tweet.slug].twitter!, ...tweet });
  }

  if (Math.random() < 0.5) items.reverse();
  return items.map((item, index) => ({
    item,
    rotate: index === 0 ? between(-4, -1.5) : between(1.5, 4),
  }));
}

// Sizes undo the card zoom (0.75, or 0.65 on short screens) so the marks draw
// like the ones on the member cards: 16px icons and a 24px wide wordmark.
// Slightly soft until the card is hovered or focused; touch screens have no
// hover, so there they stay at full strength.
function PlatformMark({ kind }: { kind: FeedItem["kind"] }) {
  const iconSize = "size-[21px] [@media(max-height:800px)]:size-[24px]";
  return (
    <span role="img" lang="zh-CN" aria-label={sourceLabels[kind]} className="flex h-6 shrink-0 items-center transition-opacity duration-(--archive-motion-base) [@media(hover:hover)]:opacity-80 group-hover:opacity-100 group-focus-within:opacity-100">
      {kind === "x" && <XIcon className={`${iconSize} text-social-twitter`} />}
      {kind === "instagram" && <Instagram className={`${iconSize} text-social-instagram`} aria-hidden="true" />}
      {kind === "tiktok" && <TikTokIcon className={`${iconSize} text-social-tiktok-mono`} />}
      {kind === "xiaohongshu" && (
        <XiaohongshuIcon height={14} viewBox="0 7.5 24 9" className="w-[32px] text-social-xiaohongshu [@media(max-height:800px)]:w-[37px]" />
      )}
    </span>
  );
}

function ShortMediaFeedCard({ item }: { item: Extract<FeedItem, { kind: "tiktok" | "xiaohongshu" }> }) {
  const { user, post } = item;
  const isXiaohongshu = item.kind === "xiaohongshu";
  return (
    <article lang={isXiaohongshu ? "zh-CN" : undefined} className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow">
      <div className="flex items-center gap-3 border-b border-border p-4">
        {user.avatar && <Image src={user.avatar} alt="" width={32} height={32} unoptimized className="size-8 shrink-0 rounded-full border border-border object-cover" />}
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{user.name}</span>
        <PlatformMark kind={item.kind} />
      </div>
      <div className="relative aspect-[16/10] w-full bg-muted">
        <Image src={post.poster} alt="" fill unoptimized className="object-cover" />
      </div>
      <div className="flex flex-col gap-2 p-4">
        {item.kind === "xiaohongshu" && item.post.title && <p className="line-clamp-1 text-sm font-bold">{item.post.title}</p>}
        <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed">
          <RichText text={post.text} platform={item.kind} mentions={item.kind === "tiktok" ? item.post.mentions : undefined} className="[&>a]:relative [&>a]:z-10" />
        </p>
        <time dateTime={post.date} className="text-xs text-muted-foreground">{formatArchiveDate(post.date)}</time>
      </div>
    </article>
  );
}

export default function HomePostFeed(props: HomePostFeedProps) {
  // A new pick on every page load; shown only after hydration so the server
  // HTML and the first client render match.
  const mounted = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [placed] = useState(() => pickItems(props));
  // The short tweet card starts on top so the taller photo card never hides it.
  const [topKey, setTopKey] = useState(() => (placed.find(({ item }) => item.kind === "x") ?? placed.at(-1))?.item.key);
  const [shuffling, setShuffling] = useState<string | null>(null);

  if (!mounted) return <div className={FRAME} />;
  if (placed.length === 0) return null;

  // Bring the card underneath to the top. The order then stays until the
  // other card is shuffled back. Cards that don't touch (short posts, tall
  // screens) have nothing to shuffle; hovering them only raises the shadow.
  const bringToTop = (card: HTMLElement, key: string) => {
    if (key === topKey || shuffling) return;
    const other = [...(card.parentElement?.children ?? [])].find((sibling) => sibling !== card);
    if (!(other instanceof HTMLElement) || !cardsOverlap(card, other)) return;
    setTopKey(key);
    setShuffling(key);
  };

  return (
    <ul aria-label="存档选摘" className={`relative ${FRAME}`}>
      {placed.map(({ item, rotate }, index) => {
        const first = index === 0;
        // During a shuffle both cards pull away from each other: the top-left
        // card goes up and left, the bottom-right card goes down and right.
        // The left card sits only ~50px from the heading, so it moves mostly up.
        const style = {
          "--r": `${rotate}deg`,
          "--z": item.key === topKey ? 2 : 1,
          "--pull-x": first ? "-2rem" : "32%",
          "--pull-y": first ? "-17%" : "14%",
        } as CSSProperties;
        const shuffleRole = shuffling === null ? undefined : shuffling === item.key ? "rise" : "sink";
        const postKind = { x: "推文", instagram: "帖子", tiktok: "作品", xiaohongshu: "笔记" }[item.kind];
        const date = item.kind === "x" ? item.tweet.date : item.post.date;
        const isShortMedia = item.kind === "tiktok" || item.kind === "xiaohongshu";
        return (
          <li
            key={item.key}
            style={style}
            data-shuffle={shuffleRole}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") bringToTop(event.currentTarget, item.key); }}
            onFocus={(event) => bringToTop(event.currentTarget, item.key)}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget && shuffleRole === "rise") setShuffling(null);
            }}
            className={`feed-card group absolute w-3/4 ${first ? "left-0 top-0" : "bottom-0 right-0"}`}
          >
            <div
              title={sourceLabels[item.kind]}
              className={`relative hero-rise ${first ? "" : "[animation-delay:150ms]"}`}
            >
              <div inert={!isShortMedia} className="[zoom:0.75] [&>article]:mb-0 group-hover:[&>article]:shadow-lg group-focus-within:[&>article]:shadow-lg [&_.grid.rounded-xl]:aspect-[2/1] [@media(max-height:800px)]:[zoom:0.65]">
                {item.kind === "x"
                  ? <TweetCard tweet={item.tweet} user={item.user} galleryLayout="grid" headerEnd={<PlatformMark kind="x" />} />
                  : item.kind === "instagram"
                    ? <InstagramPostCard post={item.post} user={item.user} headerEnd={<PlatformMark kind="instagram" />} />
                    : <ShortMediaFeedCard item={item} />}
              </div>
              <Link
                href={item.href}
                aria-label={`查看 ${item.user.name} 于 ${formatArchiveDate(date)} 发布的${postKind}，${sourceLabels[item.kind]}`}
                className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
