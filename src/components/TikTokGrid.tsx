"use client";

import type { TikTokPost, TikTokUser } from "@/lib/api";
import { Images, Play } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import TikTokLightbox from "./TikTokLightbox";

const compactCount = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 });
const PINNED_LABEL = "已置顶";

function formatDuration(duration: number) {
  const seconds = Math.floor(duration);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function getTileId(postId: string) {
  return `tiktok-post-${postId}`;
}

function setPostQuery(postId?: string) {
  const url = new URL(window.location.href);
  if (postId) url.searchParams.set("post", postId);
  else url.searchParams.delete("post");
  window.history.replaceState(null, "", url);
}

export default function TikTokGrid({ posts, userData, linkedPost, showPinned }: {
  posts: TikTokPost[];
  userData: TikTokUser;
  linkedPost?: TikTokPost;
  showPinned: boolean;
}) {
  const postId = useSearchParams().get("post");
  const selectedPost = posts.find((post) => post.id === postId)
    ?? (linkedPost?.id === postId ? linkedPost : undefined);
  const grid = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <div ref={grid} tabIndex={-1} className="grid grid-cols-3 gap-2 sm:gap-3">
        {posts.map((post) => {
          const poster = post.poster_url || post.images?.[0];
          const isSlideshow = post.type === "slideshow";
          const [year, month, day] = post.date.slice(0, 10).split("-");
          const date = `${year}年${Number(month)}月${Number(day)}日`;
          const views = post.stats?.views;
          const isPinned = showPinned && post.is_pinned === true;
          const label = [
            isPinned && PINNED_LABEL,
            `${date}的${isSlideshow ? "图集" : "视频"}`,
            views !== undefined && `${compactCount.format(views)}次播放`,
          ].filter(Boolean).join("，");

          return (
            <button
              key={post.id}
              id={getTileId(post.id)}
              type="button"
              aria-haspopup="dialog"
              aria-label={label}
              onClick={(event) => {
                trigger.current = event.currentTarget;
                setPostQuery(post.id);
              }}
              className="group relative grid aspect-[3/4] w-full scroll-mt-24 cursor-pointer place-items-center overflow-hidden rounded-lg bg-zinc-800 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {poster ? (
                <Image src={poster} alt="" fill unoptimized className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-[1.04]" />
              ) : isSlideshow ? (
                <Images size={24} aria-hidden="true" />
              ) : (
                <Play size={24} aria-hidden="true" />
              )}
              {isPinned && (
                <span aria-hidden="true" className="absolute left-1.5 top-1.5 rounded-sm bg-[#fe2c55] px-1.5 py-0.5 text-sm font-bold text-white sm:left-2 sm:top-2">
                  {PINNED_LABEL}
                </span>
              )}
              {isSlideshow && (
                <span className="absolute right-1.5 top-1.5 rounded-md bg-black/50 p-1.5 text-white sm:right-2 sm:top-2">
                  <Images size={14} aria-hidden="true" />
                </span>
              )}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-1 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1.5 pt-6 text-xs font-bold tabular-nums text-white sm:px-2.5 sm:pb-2.5">
                {views !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Play size={12} className="fill-current" />{compactCount.format(views)}
                  </span>
                )}
                {!isSlideshow && post.duration !== undefined && (
                  <span className="ml-auto">{formatDuration(post.duration)}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <TikTokLightbox
        post={selectedPost}
        user={userData}
        onClose={() => setPostQuery()}
        onRestoreFocus={(id) => {
          const target = trigger.current ?? document.getElementById(getTileId(id)) ?? grid.current;
          target?.focus({ preventScroll: Boolean(trigger.current) });
          trigger.current = null;
        }}
      />
    </>
  );
}
