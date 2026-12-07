"use client";

import type { XiaohongshuPost, XiaohongshuUser } from "@/lib/api";
import { formatArchiveDate } from "@/lib/archive-date";
import { getXiaohongshuCover } from "@/lib/xiaohongshu";
import { CircleDot, Images, Play } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import XiaohongshuMetric from "./XiaohongshuMetric";
import XiaohongshuNoteDialog from "./XiaohongshuNoteDialog";

function postButtonId(id: string) {
  return `xiaohongshu-note-${id}`;
}

function setPostQuery(id?: string) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("post", id);
  else url.searchParams.delete("post");
  window.history.replaceState(null, "", url);
}

export default function XiaohongshuGrid({ posts, user, linkedPost }: {
  posts: XiaohongshuPost[];
  user: XiaohongshuUser;
  linkedPost?: XiaohongshuPost;
}) {
  const postId = useSearchParams().get("post");
  const post = posts.find((entry) => entry.id === postId) ?? (linkedPost?.id === postId ? linkedPost : undefined);
  const grid = useRef<HTMLUListElement>(null);

  return (
    <>
      <div className="@container">
        <ul ref={grid} role="list" aria-label="小红书笔记" tabIndex={-1} className="grid auto-rows-fr grid-cols-2 gap-3 @min-[540px]:grid-cols-3 sm:gap-4">
          {posts.map((entry) => {
            const { url } = getXiaohongshuCover(entry);
            const title = entry.title || entry.text?.trim().split("\n")[0] || "小红书笔记";
            const isLive = entry.media.some((item) => item.type === "live");
            const isVideo = entry.type === "video" || entry.media.some((item) => item.type === "video");

            return (
              <li key={entry.id} className="min-w-0">
                <button
                  id={postButtonId(entry.id)}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setPostQuery(entry.id)}
                  className="flex h-full w-full cursor-pointer flex-col rounded-2xl border border-border bg-card text-left shadow-sm hover:border-social-xiaohongshu/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="relative grid aspect-3/4 w-full shrink-0 place-items-center overflow-hidden rounded-t-[calc(1rem-1px)] bg-muted text-muted-foreground">
                    {url ? <Image src={url} alt="" fill unoptimized className="object-cover object-center" /> : <Images size={24} aria-hidden="true" />}
                    {(isVideo || isLive) && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2 py-1 text-xs font-semibold text-white">
                        {isVideo ? <><Play size={12} aria-hidden="true" className="fill-current" />视频</> : <><CircleDot size={13} aria-hidden="true" />实况</>}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col px-2.5 py-2.5 sm:px-3 sm:py-3">
                    <span className="line-clamp-2 text-sm font-bold leading-5 wrap-anywhere" title={title}>{title}</span>
                    <span className="mt-auto flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 pt-1">
                      <time dateTime={entry.date} className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">{formatArchiveDate(entry.date)}</time>
                      {entry.stats?.likes != null && (
                        <span className="ml-auto flex"><XiaohongshuMetric kind="likes" count={entry.stats.likes} /></span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <XiaohongshuNoteDialog post={post} user={user} onClose={(id, requested) => {
        if (requested) setPostQuery();
        const target = document.getElementById(postButtonId(id)) ?? grid.current;
        target?.focus({ preventScroll: true });
      }} />
    </>
  );
}
