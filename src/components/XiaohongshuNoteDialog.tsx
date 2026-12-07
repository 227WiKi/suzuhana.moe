"use client";

import type { XiaohongshuMedia, XiaohongshuPost, XiaohongshuUser } from "@/lib/api";
import { getXiaohongshuSearchHref, splitXiaohongshuText } from "@/lib/xiaohongshu";
import { ChevronLeft, ChevronRight, CircleDot, Play, UserRound, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import CarouselPageIndicator from "./CarouselPageIndicator";
import ArchiveDetailMedia from "./ArchiveDetailMedia";
import RichText from "./RichText";
import { useArchiveBackdropDismiss, useArchiveDialog } from "./useArchiveDialog";
import XiaohongshuMetric from "./XiaohongshuMetric";
import closeStyles from "./ArchiveDialogClose.module.css";
import styles from "./XiaohongshuNoteDialog.module.css";
import XiaohongshuVerifiedBadge from "./XiaohongshuVerifiedBadge";

const overlayControl = "grid size-11 place-items-center rounded-full border border-white/20 bg-zinc-950/75 text-white hover:bg-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const metricKinds = ["likes", "collects", "comments"] as const;

function NoteMedia({ item, index }: { item: XiaohongshuMedia; index: number }) {
  return (
    <ArchiveDetailMedia
      type={item.type === "image" ? "image" : "video"}
      src={item.url}
      alt={`第 ${index + 1} 张图片`}
      width={item.width}
      height={item.height}
      poster={item.type === "image" ? undefined : item.poster}
    >
      {item.type !== "image" && (
        <span className="pointer-events-none absolute top-3 left-3 z-30 inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2.5 py-1 text-xs font-semibold">
          {item.type === "live" ? <><CircleDot size={14} aria-hidden="true" />实况</> : <><Play size={13} aria-hidden="true" className="fill-current" />视频</>}
        </span>
      )}
    </ArchiveDetailMedia>
  );
}

function NoteContent({ post, user, titleId, swapped, onClose }: {
  post: XiaohongshuPost;
  user: XiaohongshuUser;
  titleId: string;
  swapped: boolean;
  onClose: () => void;
}) {
  const media: XiaohongshuMedia[] = post.media?.length ? post.media : (post.images ?? []).map((url) => ({ type: "image", url }));
  const [index, setIndex] = useState(0);
  const [hasMoved, setHasMoved] = useState(swapped);
  const mediaGroup = useRef<HTMLDivElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const item = media[index];
  const move = (step: number) => {
    const nextIndex = index + step;
    if (nextIndex < 0 || nextIndex >= media.length) return;
    if ((nextIndex === 0 && document.activeElement === previousButton.current)
      || (nextIndex === media.length - 1 && document.activeElement === nextButton.current)) {
      mediaGroup.current?.focus({ preventScroll: true });
    }
    setHasMoved(true);
    setIndex(nextIndex);
  };

  const inlineTags = new Set(splitXiaohongshuText(post.text ?? "").flatMap(({ label, isLink }) =>
    isLink && /^[#＃]/.test(label) ? [label.slice(1)] : []));
  const additionalTags = [...new Set(post.tags)].filter((tag) => !inlineTags.has(tag));
  const date = post.date?.slice(0, 10);

  return (
    <div
      className={styles.layout}
      onKeyDown={(event) => {
        if (media.length < 2 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.target instanceof Element && event.target.closest("media-controller")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <button
        type="button"
        className={`${closeStyles.close} ${closeStyles.focusRing}`}
        aria-label="关闭笔记详情"
        autoFocus
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div ref={mediaGroup} role="group" aria-label="笔记媒体" tabIndex={-1} className={styles.media + " relative grid min-h-0 min-w-0 place-items-center overflow-hidden bg-zinc-950 text-white focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-white"}>
        {item ? (
          <div key={`${index}-${item.url}`} className="absolute inset-0" data-archive-media-swap={hasMoved ? "" : undefined}>
            <NoteMedia item={item} index={index} />
          </div>
        ) : (
          <p className="p-6 text-center text-sm">此笔记没有媒体。</p>
        )}
        {index > 0 && (
          <button ref={previousButton} type="button" className={overlayControl + " absolute left-2 z-40"} aria-label="上一项媒体" onClick={() => move(-1)}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        )}
        {index < media.length - 1 && (
          <button ref={nextButton} type="button" className={overlayControl + " absolute right-2 z-40"} aria-label="下一项媒体" onClick={() => move(1)}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        )}
        {post.type !== "video" && media.length > 1 && (
          <CarouselPageIndicator items={media} activeIndex={index} aboveControls={item?.type !== "image"} />
        )}
      </div>

      <section
        aria-label="笔记信息"
        tabIndex={0}
        className="min-h-0 min-w-0 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent md:px-6"
      >
        <header className="flex items-center gap-2.5 md:pr-10">
          <div className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border">
            {user.avatar ? <Image src={user.avatar} alt="" fill unoptimized className="object-cover" /> : <UserRound size={16} aria-hidden="true" />}
          </div>
          <div className="flex min-w-0 items-center gap-[0.3em] text-base font-bold">
            <span className="min-w-0 wrap-anywhere">{user.name?.trim() || "笔记作者"}</span>
            <XiaohongshuVerifiedBadge verified={user.verified} />
          </div>
        </header>
        <h1 id={titleId} className="mt-4 text-lg leading-snug font-bold wrap-anywhere sm:text-xl">{post.title?.trim() || "小红书笔记"}</h1>
        {post.text && (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 wrap-anywhere">
            <RichText text={post.text} platform="xiaohongshu" />
          </p>
        )}
        {additionalTags.length > 0 && (
          <ul aria-label="话题" className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-accent">
            {additionalTags.map((tag) => (
              <li key={tag}><a href={getXiaohongshuSearchHref(tag)} target="_blank" rel="noopener noreferrer" className="wrap-anywhere hover:underline">#{tag}</a></li>
            ))}
          </ul>
        )}
        {date && <time dateTime={date} className="mt-4 block text-xs tabular-nums text-muted-foreground">{date}</time>}
        {metricKinds.some((kind) => post.stats?.[kind] != null) && (
          <div role="group" aria-label="互动数据" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3">
            {metricKinds.map((kind) => <XiaohongshuMetric key={kind} kind={kind} count={post.stats?.[kind]} />)}
          </div>
        )}
      </section>
    </div>
  );
}

export default function XiaohongshuNoteDialog({ post, user, onClose }: {
  post?: XiaohongshuPost;
  user: XiaohongshuUser;
  onClose: (id: string, requested: boolean) => void;
}) {
  const { panelRef, phase, rendered, swapped, requestClose } = useArchiveDialog<XiaohongshuPost, HTMLDialogElement>(
    post, (closedPost, requested) => onClose(closedPost.id, requested),
  );
  const backdropDismiss = useArchiveBackdropDismiss(requestClose);
  const titleId = useId();
  const open = Boolean(rendered);

  useEffect(() => {
    const element = panelRef.current;
    if (open && !element?.open) element?.showModal();
  }, [open, panelRef]);

  return (
    <dialog
      ref={panelRef}
      closedby="any"
      data-archive-dialog-panel={phase}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      {...backdropDismiss}
      className={styles.dialog + " fixed inset-0 m-auto h-fit w-fit max-h-none max-w-none overflow-hidden overscroll-contain rounded-2xl bg-card text-foreground shadow-xl backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-black/70"}
    >
      {rendered && <NoteContent key={rendered.id} post={rendered} user={user} titleId={titleId} swapped={swapped} onClose={requestClose} />}
    </dialog>
  );
}
