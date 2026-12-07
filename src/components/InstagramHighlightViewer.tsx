"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import type { InstagramHighlight } from "@/lib/api";
import InstagramVideoPlayer from "./InstagramVideoPlayer";
import { useArchiveBackdropDismiss, type ArchiveDialogPhase } from "./useArchiveDialog";
import closeStyles from "./ArchiveDialogClose.module.css";

export function InstagramHighlightCover({ highlight }: { highlight: InstagramHighlight }) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const first = highlight.items[0];
  const sources = [
    { url: highlight.cover_url?.trim(), type: "image" },
    { url: first?.poster?.trim(), type: "image" },
    { url: first?.url, type: first?.type },
  ];
  const source = sources.find(({ url }) => url && !failedSources.includes(url));
  const url = source?.url;
  const markFailed = () => {
    if (url) setFailedSources((previous) => [...previous, url]);
  };

  return (
    <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground">
      {url ? (
        source?.type === "video" ? (
          <video
            key={url}
            src={url}
            aria-hidden="true"
            muted
            playsInline
            preload="metadata"
            onError={markFailed}
            className="size-full object-cover"
          />
        ) : (
          <img
            key={url}
            src={url}
            alt=""
            loading="lazy"
            onError={markFailed}
            className="size-full object-cover"
          />
        )
      ) : <Images size={18} aria-hidden="true" />}
    </span>
  );
}

function HighlightImage({ src, label }: { src: string; label: string }) {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <p role="status" className="m-auto text-sm text-white/75">图片加载失败</p>
  ) : (
    <img src={src} alt={label} className="size-full object-cover object-center" onError={() => setFailed(true)} />
  );
}

function formatDate(value: string) {
  // The archive date starts with the UTC calendar date, independent of the browser's time zone.
  const date = /^(\d{4})-(\d{2})-(\d{2})(?:[T ]|$)/.exec(value);
  return date ? `${date[1]}年${Number(date[2])}月${Number(date[3])}日` : null;
}

interface InstagramHighlightViewerProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  phase: ArchiveDialogPhase;
  swapped: boolean;
  highlight: InstagramHighlight;
  itemIndex: number;
  canGoBack: boolean;
  canGoForward: boolean;
  onStep: (direction: -1 | 1) => void;
  onSelectItem: (index: number) => void;
  onClose: () => void;
}

const actionClass = "icon-control shrink-0 rounded-full bg-black/55 text-white transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-disabled:opacity-35";
const scrollKeys = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);
const mediaRanges = "input, [role=slider], media-time-range, media-volume-range";

export default function InstagramHighlightViewer({
  dialogRef,
  phase,
  swapped,
  highlight,
  itemIndex,
  canGoBack,
  canGoForward,
  onStep,
  onSelectItem,
  onClose,
}: InstagramHighlightViewerProps) {
  const backdropDismiss = useArchiveBackdropDismiss(onClose);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const item = highlight.items[itemIndex];
  const date = formatDate(item.date);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
      closeRef.current?.focus({ preventScroll: true });
    }

    // WebKit can chain gestures to the page even with overscroll containment.
    function preventScroll(event: WheelEvent | TouchEvent) {
      if (!dialog?.open || event.ctrlKey || ("touches" in event && event.touches.length > 1)) return;
      event.preventDefault();
    }

    function preventKeyScroll(event: globalThis.KeyboardEvent) {
      if (!dialog?.open || event.defaultPrevented || event.metaKey || event.ctrlKey || !scrollKeys.has(event.key)) return;
      const usesKey = event.composedPath().some((target) => target instanceof Element && (
        target.matches(mediaRanges) || (event.key === " " && target.matches("button, [role=button], media-controller"))
      ));
      if (!usesKey) event.preventDefault();
    }

    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", preventKeyScroll);
    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", preventKeyScroll);
    };
  }, [dialogRef]);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.nativeEvent.composedPath().some((target) =>
      target instanceof Element && target.matches(mediaRanges)
    )) return;

    event.preventDefault();
    event.stopPropagation();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    if (!(direction === -1 ? canGoBack : canGoForward)) return;
    if (event.target instanceof Element && event.target.closest("[data-story-media], [data-story-segments]")) {
      closeRef.current?.focus({ preventScroll: true });
    }
    onStep(direction);
  }

  // The viewport-bound frame sets the dialog height. The native cap can cut off its bottom corners.
  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      data-archive-dialog-panel={phase}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      {...backdropDismiss}
      onKeyDownCapture={handleKeyDown}
      className="fixed inset-0 m-auto w-[var(--story-width)] max-h-none max-w-none overflow-hidden overscroll-contain bg-transparent text-white [--story-width:min(calc(100dvw_-_1rem),calc((100dvh_-_1rem)*9/16),28rem)] backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-black sm:w-[calc(var(--story-width)+7rem)] sm:[--story-width:min(calc(100dvw_-_8rem),calc((100dvh_-_2rem)*9/16),28rem)]"
    >
      <div className="relative mx-auto aspect-[9/16] w-[var(--story-width)] overflow-hidden rounded-2xl bg-zinc-950">
        <div key={`${highlight.id}:${item.id}:${itemIndex}`} data-story-media data-archive-media-swap={swapped ? "" : undefined} className="absolute inset-0 flex">
          {item.type === "video" ? (
            <InstagramVideoPlayer src={item.url} poster={item.poster} variant="neutral" objectFit="cover" />
          ) : (
            <HighlightImage src={item.url} label={`第 ${itemIndex + 1} 条快拍`} />
          )}
        </div>

        <header className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-linear-to-b from-black/90 via-black/65 to-transparent px-3 pb-8 pt-1">
          <div role="group" aria-label="快拍进度" data-story-segments className="pointer-events-auto flex gap-1">
            {highlight.items.map((story, index) => (
              <button
                key={story.id}
                type="button"
                aria-label={`查看第 ${index + 1} 条快拍`}
                aria-current={index === itemIndex ? "step" : undefined}
                className="flex h-6 min-w-0 flex-1 cursor-pointer items-center rounded focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
                onClick={() => onSelectItem(index)}
              >
                <span aria-hidden="true" className={`h-0.5 w-full rounded-full ${index < itemIndex ? "bg-white" : index === itemIndex ? "bg-white/75" : "bg-white/30"}`} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="size-9 shrink-0 rounded-full border border-white/40">
              <InstagramHighlightCover key={highlight.id} highlight={highlight} />
            </span>
            <div className="min-w-0 flex-1">
              <h1 id={titleId} className="truncate text-sm font-semibold">{highlight.title}</h1>
              {date && <time className="block truncate text-xs text-white/80" dateTime={item.date.slice(0, 10)}>{date}</time>}
            </div>
            <span aria-live="polite" aria-atomic="true" className="shrink-0 text-xs tabular-nums text-white/80">
              <span className="sr-only">快拍 </span>{itemIndex + 1} / {highlight.items.length}
            </span>
            <button
              ref={closeRef}
              type="button"
              aria-label="关闭精选快拍"
              onClick={onClose}
              className={`${closeStyles.focusRing} icon-control pointer-events-auto relative shrink-0 cursor-pointer rounded-full bg-black/55 text-white transition-colors hover:bg-black/80`}
            >
              <X size={21} aria-hidden="true" />
            </button>
          </div>
        </header>
      </div>

      <button
        type="button"
        aria-label="上一条"
        aria-disabled={!canGoBack}
        onClick={() => onStep(-1)}
        className={`${actionClass} absolute left-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer aria-disabled:cursor-default`}
      >
        <ChevronLeft size={22} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="下一条"
        aria-disabled={!canGoForward}
        onClick={() => onStep(1)}
        className={`${actionClass} absolute right-2 top-1/2 z-30 -translate-y-1/2 cursor-pointer aria-disabled:cursor-default`}
      >
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </dialog>
  );
}
