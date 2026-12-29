"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Hash, MessageCircle, Play, RefreshCw } from "lucide-react";
import type { ArchivePlatform } from "@/lib/api";
import type { HeroExtract, HeroPost } from "@/lib/hero-posts";
import { formatArchiveDate } from "@/lib/archive-date";
import { FRAME_CROP } from "@/lib/frame-crop";
import { getArchivePath } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./ui/button";

export type HeroMembers = Record<string, { name: string; avatar: string }>;

const apps: Record<ArchivePlatform, { name: string; icon: string }> = {
  twitter: { name: "X", icon: "/icons/apps/x.webp" },
  instagram: { name: "Instagram", icon: "/icons/apps/instagram.webp" },
  tiktok: { name: "TikTok", icon: "/icons/apps/tiktok.webp" },
  xiaohongshu: { name: "小红书", icon: "/icons/apps/xiaohongshu.webp" },
};

const extracts = {
  title: { verb: "关于", icon: FileText, chip: "bg-rose-100 text-social-xiaohongshu dark:bg-rose-950", label: "" },
  tag: { verb: "关于", icon: Hash, chip: "bg-sky-100 text-accent dark:bg-sky-950", label: "text-accent" },
  excerpt: { verb: "写着", icon: MessageCircle, chip: "bg-[#e9ecf1] dark:bg-[#2a2e38]", label: "" },
};

const mediaTones = {
  photo: "border-pink-600/25 bg-pink-50 text-pink-600 dark:border-pink-400/25 dark:bg-[#331d2a] dark:text-pink-400",
  video: "border-indigo-600/25 bg-indigo-50 text-indigo-600 dark:border-indigo-400/25 dark:bg-[#1f2140] dark:text-indigo-300",
  note: "border-rose-600/25 bg-rose-50 text-rose-600 dark:border-rose-400/25 dark:bg-[#351b22] dark:text-rose-400",
  text: "border-border bg-muted dark:bg-[#1f2127]",
};

function mediaLabel({ platform, media }: HeroPost) {
  if (!media) return "1 条帖子";
  if (platform === "xiaohongshu") return media.type === "video" ? "视频笔记" : "图文笔记";
  return media.type === "video" ? `${media.count} 段视频` : `${media.count} 张照片`;
}

/**
 * Picks an unseen post, first from the member and platform pairs shown least,
 * then one that changes both member and platform. Starts over once all are seen.
 */
function pickNext(posts: HeroPost[], current: HeroPost, seen: Set<string>) {
  let pool = posts.filter((post) => !seen.has(post.id));
  if (!pool.length) {
    seen.clear();
    seen.add(current.id);
    pool = posts.filter((post) => post.id !== current.id);
  }
  const source = (post: HeroPost) => `${post.slug}/${post.platform}`;
  const shown = new Map<string, number>();
  for (const post of posts) {
    if (seen.has(post.id)) shown.set(source(post), (shown.get(source(post)) ?? 0) + 1);
  }
  const rank = (post: HeroPost) => (shown.get(source(post)) ?? 0) * 3
    + Number(post.slug === current.slug) + Number(post.platform === current.platform);
  const best = Math.min(...pool.map(rank));
  const candidates = pool.filter((post) => rank(post) === best);
  // Pick the pair before the post, so pairs with more posts are not favoured.
  const sources = [...new Set(candidates.map(source))];
  const chosen = sources[Math.floor(Math.random() * sources.length)];
  const fromChosen = candidates.filter((post) => source(post) === chosen);
  return fromChosen[Math.floor(Math.random() * fromChosen.length)];
}

// Sizes are in em of the sentence, so one set of numbers covers every
// breakpoint. On phones the longest line (a two-digit month and day followed by
// Instagram) is about 14.4em, and the font size keeps it on one line. The ::after
// box extends the tap target over the gap between lines.
const capsuleClass = "relative inline-flex h-[1.24em] items-center border-(length:--edge) p-[0.15em] shadow-[0_4px_14px_-2px_rgb(0_0_0/6%)] transition-[filter,box-shadow] after:absolute after:-inset-x-px after:-inset-y-[0.18em] hover:shadow-md hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:brightness-125 [--edge:1px] md:[--edge:1.5px]";
const neutralTone = "border-border bg-card";
const labelClass = "text-[0.72em] tracking-[-0.01em]";
// Capsule height (1.24em) minus both edges and both 0.15em paddings.
// Both dimensions are definite, and images are out of flow so their intrinsic
// widths cannot affect WebKit's flex sizing. The corners stay concentric.
const tileClass = "relative flex size-[calc(0.94em-2*var(--edge))] shrink-0 items-center justify-center overflow-hidden rounded-[calc(0.21em-var(--edge))]";
const imageClass = "absolute inset-0 size-full object-cover";
const insetRing = "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/10 after:ring-inset dark:after:ring-white/15";

// The sentence appears in reading order, in milliseconds: a capsule comes in
// whole, then the words after it are typed, then the next capsule.
const CHARACTER_STEP = 40;
const CAPSULE_STEP = 110;

/** Start times when every word follows a capsule. */
function planSentence(words: string[]) {
  let clock = 0;
  return words.map((word) => {
    const capsule = clock;
    const text = capsule + CAPSULE_STEP;
    clock = text + word.length * CHARACTER_STEP;
    return { capsule, text };
  });
}

/** A word typed one character at a time. Screen readers get it in one piece. */
function Word({ text, at, last = false }: { text: string; at: number; last?: boolean }) {
  return (
    <span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(text, (character, index) => {
          const rest = index === text.length - 1 ? CHARACTER_STEP + CAPSULE_STEP : CHARACTER_STEP;
          return (
            <span
              key={index}
              data-last={last || undefined}
              className="type-char"
              style={{ "--at": `${at + index * CHARACTER_STEP}ms`, "--for": `${rest}ms` } as CSSProperties}
            >
              {character}
            </span>
          );
        })}
      </span>
    </span>
  );
}

function Capsule({ href, tone = neutralTone, className, at, children }: {
  href: string;
  tone?: string;
  className?: string;
  at: number;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      style={{ animationDelay: `${at}ms` }}
      className={cn(capsuleClass, "gap-[0.24em] rounded-[0.36em] pr-[0.4em]", tone, "hero-swap", className)}
    >
      {children}
    </Link>
  );
}

function CalendarIcon({ date }: { date: string }) {
  const [, month, day] = date.split("-").map(Number);
  return (
    <span aria-hidden="true" className={cn(tileClass, "flex-col items-stretch justify-start border border-[#d6dae2] bg-white text-[#171717] dark:border-border dark:bg-[#1c1f26] dark:text-foreground")}>
      <span className="flex h-[0.29em] items-center justify-center bg-[#f43f5e] text-white">
        <span className="text-[0.2em] leading-none">{month}月</span>
      </span>
      <span className="flex flex-1 items-center justify-center">
        <span className="text-[0.36em] font-black leading-none">{day}</span>
      </span>
    </span>
  );
}

function ExtractLabel({ extract }: { extract: HeroExtract }) {
  const quote = (text: string) => extract.kind === "excerpt" ? `「${text}」` : text;
  if (!extract.short) return quote(extract.text);
  return (
    <>
      <span className="md:hidden">{quote(extract.short)}</span>
      <span className="hidden md:inline">{quote(extract.text)}</span>
    </>
  );
}

// Zero-height flex line breaks: three lines from md up, four on phones.
function Break({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("h-0 basis-full", className)} />;
}

export default function HomeHero({ posts, members }: { posts: HeroPost[]; members: HeroMembers }) {
  // The server and the first client render both show the newest post; anything
  // random only happens after hydration.
  const [{ current, swaps }, setState] = useState({ current: posts[0], swaps: 0 });
  const seen = useRef(new Set<string>());
  const next = useRef<HeroPost | null>(null);

  // Choose the next post ahead of time so its picture is ready on click.
  // One whose picture fails to load is dropped and another takes its place.
  useEffect(() => {
    if (posts.length < 2) return;
    let cancelled = false;
    seen.current.add(current.id);
    const prepare = (attempts: number) => {
      const candidate = pickNext(posts, current, seen.current);
      next.current = candidate;
      if (!candidate.media) return;
      const image = new Image();
      image.onerror = () => {
        if (cancelled || attempts <= 1) return;
        seen.current.add(candidate.id);
        prepare(attempts - 1);
      };
      image.src = candidate.media.thumb;
    };
    prepare(5);
    return () => { cancelled = true; };
  }, [posts, current]);

  const member = members[current.slug];
  const app = apps[current.platform];
  const archiveHref = getArchivePath(current.slug, current.platform);
  const postHref = `${archiveHref}?post=${encodeURIComponent(current.id)}`;
  const { media, extract } = current;
  const extractStyle = extract && extracts[extract.kind];
  const ExtractIcon = extractStyle?.icon;

  const words = ["于", "在", "发布了", ...(extractStyle ? [extractStyle.verb] : []), "。"];
  const plan = planSentence(words);
  const typed = (index: number) => ({ text: words[index], at: plan[index].text });
  const fullStop = <Word {...typed(words.length - 1)} last />;

  const showNext = () => {
    const post = next.current;
    if (post) setState({ current: post, swaps: swaps + 1 });
  };

  return (
    <div className="flex flex-col items-center gap-8 md:gap-12">
      <p
        lang="zh-CN"
        aria-live="polite"
        aria-atomic="true"
        className="flex min-h-[6.4em] flex-wrap content-center items-center justify-center gap-x-[0.28em] whitespace-nowrap text-[min(calc((100vw-2rem)/14.6),2.25rem)] font-bold leading-[1.24] tracking-[-0.02em] *:my-[0.18em] md:min-h-[4.8em] md:text-[min(5.4vw,3.125rem)]"
      >
        {/* A new key restarts the motion from scratch, even halfway through. */}
        <Fragment key={swaps}>
          <Capsule at={plan[0].capsule} href={`/${current.slug}`} className="rounded-full pr-[0.44em]">
            <span className={cn(tileClass, "rounded-full")}>
              <img src={member.avatar} alt="" className={imageClass} />
            </span>
            <span className="text-[0.76em] tracking-[-0.01em]">{member.name}</span>
          </Capsule>
          <Word {...typed(0)} />
          <Break className="my-0! md:hidden" />
          <Capsule at={plan[1].capsule} href={`${archiveHref}?from=${current.date}&to=${current.date}`} tone="border-border bg-muted shadow-none dark:bg-[#1f2127]">
            <CalendarIcon date={current.date} />
            <time dateTime={current.date} className={labelClass}>{formatArchiveDate(current.date)}</time>
          </Capsule>
          <Break className="my-0! hidden md:block" />
          <Word {...typed(1)} />
          <Capsule at={plan[2].capsule} href={archiveHref}>
            <span className={cn(tileClass, insetRing)}>
              <img src={app.icon} alt="" width={128} height={128} className={imageClass} />
            </span>
            <span className={labelClass}>{app.name}</span>
          </Capsule>
          <Break className="my-0! md:hidden" />
          <Word {...typed(2)} />
          <span className="inline-flex items-center gap-[0.28em]">
            <Capsule at={plan[3].capsule} href={postHref} tone={mediaTones[!media ? "text" : current.platform === "xiaohongshu" ? "note" : media.type]}>
              {media ? (
                <span className={cn(tileClass, "bg-muted", insetRing)}>
                  <img src={media.thumb} alt="" decoding="async" className={cn(imageClass, current.framed && FRAME_CROP)} />
                  {media.type === "video" ? (
                    <span className="absolute inset-0 m-auto flex size-[0.43em] items-center justify-center rounded-full bg-black/65 text-white">
                      <Play aria-hidden="true" className="ml-[0.02em] size-[0.2em] fill-current" />
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className={cn(tileClass, "bg-card text-muted-foreground")}>
                  <FileText aria-hidden="true" className="size-[0.44em]" />
                </span>
              )}
              <span className={labelClass}>{mediaLabel(current)}</span>
            </Capsule>
            {extract ? null : fullStop}
          </span>
          {extract && extractStyle && ExtractIcon ? (
            <>
              <Break className="my-0!" />
              <Word {...typed(3)} />
              <span className="inline-flex items-center gap-[0.28em]">
                <Capsule at={plan[4].capsule} href={postHref} className="pr-[0.44em]">
                  <span className={cn(tileClass, extractStyle.chip)}>
                    <ExtractIcon aria-hidden="true" className="size-[0.44em]" />
                  </span>
                  <span lang={extract.kind === "title" ? undefined : "ja"} className={cn("text-[0.68em] tracking-[-0.01em]", extractStyle.label)}>
                    <ExtractLabel extract={extract} />
                  </span>
                </Capsule>
                {fullStop}
              </span>
            </>
          ) : null}
        </Fragment>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5 md:gap-3.5">
        <Link href={postHref} className={cn(buttonVariants({ size: "lg" }), "rounded-full px-4 motion-safe:active:scale-[0.97] dark:border-transparent sm:px-6 md:text-[15px]")}>
          查看这条动态
          <ArrowRight aria-hidden="true" className="transition-transform duration-(--archive-motion-base) motion-safe:group-hover/button:translate-x-0.5 motion-safe:group-focus-visible/button:translate-x-0.5" />
        </Link>
        {posts.length > 1 ? (
          <Button variant="secondary" size="lg" onClick={showNext} className="rounded-full px-4 motion-safe:active:scale-[0.97] dark:border-transparent dark:bg-[#1c1f26] dark:hover:bg-muted sm:px-6 md:text-[15px]">
            {/* The wrapper turns once more per click, the icon itself leans on hover. */}
            <span
              style={{ "--spin": `${swaps * 360}deg` } as CSSProperties}
              className="inline-flex transition-transform duration-600 ease-out motion-safe:transform-[rotate(var(--spin))]"
            >
              <RefreshCw aria-hidden="true" className="transition-transform duration-300 ease-out motion-safe:group-hover/button:transform-[rotate(45deg)]" />
            </span>
            换一条看看
          </Button>
        ) : null}
      </div>
    </div>
  );
}
