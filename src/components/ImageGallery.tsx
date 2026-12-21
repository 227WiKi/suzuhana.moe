"use client";

import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { Media } from "@/lib/api";
import { AlertCircle, ArrowLeft, ArrowRight, Play } from "lucide-react";
import { useLightbox } from "./LightboxProvider";

export type ImageGalleryLayout = "carousel" | "grid";

interface ImageGalleryProps {
  media: Media[];
  /** "carousel" scrolls sideways like X; "grid" is the fixed-ratio grid the home feed crops to 2:1. */
  layout?: ImageGalleryLayout;
  /**
   * Smaller media for quoted posts. The corners are 8px so they stay
   * concentric with the quote card (21px radius, 1px border, 12px padding).
   */
  compact?: boolean;
}

// Ordinary portrait and landscape photos keep their full frame; only very
// long panoramas or strips are trimmed to fit the row.
const MIN_RATIO = 0.56;
const MAX_RATIO = 1.9;
const FALLBACK_RATIO = 3 / 4;

function clampRatio(ratio: number) {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
}

function knownRatio(media: Media) {
  return media.width && media.height ? media.width / media.height : null;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function MediaError({ className, onRetry }: { className?: string; onRetry: () => void }) {
  return (
    <div className={`w-full h-full bg-muted flex flex-col items-center justify-center text-muted-foreground p-2 text-center select-none border border-border ${className ?? ""}`}>
      <AlertCircle size={16} aria-hidden="true" className="mb-2" />
      <span className="text-sm">媒体加载失败</span>
      <button type="button" onClick={onRetry} className="control-size mt-2 rounded-lg px-3 text-sm underline">重试</button>
    </div>
  );
}

function PlayBadge() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/90 dark:bg-black/60 rounded-full flex items-center justify-center shadow-sm motion-safe:group-hover:scale-110 transition">
        <Play size={20} className="fill-black dark:fill-white text-foreground ml-1" />
      </div>
    </div>
  );
}

/** One media item drawn to fill its box; the box decides the shape. */
function MediaPreview({
  media,
  className,
  onError,
  onSize,
  reserveSize = true,
}: {
  media: Media;
  className: string;
  onError: () => void;
  onSize?: (width: number, height: number) => void;
  /** Sets width/height so the box keeps its shape before the image loads. */
  reserveSize?: boolean;
}) {
  const isVideo = media.type === "video";
  const previewUrl = media.thumbnail_url || media.url;
  const hasVideoPoster = isVideo && previewUrl !== media.url;

  if (isVideo && !hasVideoPoster) {
    return (
      <video
        src={media.url}
        className={className}
        muted
        playsInline
        preload="metadata"
        onError={onError}
        onLoadedMetadata={(event: SyntheticEvent<HTMLVideoElement>) => {
          onSize?.(event.currentTarget.videoWidth, event.currentTarget.videoHeight);
        }}
      />
    );
  }

  return (
    <img
      src={previewUrl}
      alt={isVideo ? "视频封面" : "图片"}
      width={reserveSize ? media.width : undefined}
      height={reserveSize ? media.height : undefined}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={onError}
      onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
        onSize?.(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight);
      }}
      className={className}
    />
  );
}

/** The fixed-ratio grid, kept for the home feed cards. */
function GridGalleryItem({ media, onClick }: { media: Media; onClick: () => void }) {
  const [isError, setIsError] = useState(false);
  const isVideo = media.type === "video";
  const isImage = !isVideo || Boolean(media.thumbnail_url && media.thumbnail_url !== media.url);

  if (isError) return <MediaError onRetry={() => setIsError(false)} />;

  return (
    <div onClick={onClick} className="w-full h-full relative group cursor-pointer">
      <MediaPreview
        media={media}
        reserveSize={false}
        onError={() => setIsError(true)}
        className={`w-full h-full object-cover ${isImage ? "motion-safe:hover:scale-105 transition-transform" : ""}`}
      />
      <div className={`absolute inset-0 transition-colors pointer-events-none ${
        isVideo ? "bg-black/10 group-hover:bg-black/20" : "bg-black/0 group-hover:bg-black/10"
      }`} />
      {isVideo && <PlayBadge />}
    </div>
  );
}

function GridGallery({ media, onOpen }: { media: Media[]; onOpen: (index: number) => void }) {
  const gridClassName = (() => {
    switch (media.length) {
      case 1: return "grid-cols-1";
      case 2: return "grid-cols-2 aspect-[2/1]";
      case 3: return "grid-cols-2 aspect-[2/1]";
      default: return "grid-cols-2 aspect-square";
    }
  })();

  return (
    <div className={`grid gap-1 rounded-xl overflow-hidden mt-3 border border-border ${gridClassName}`}>
      {media.map((item, index) => (
        <div key={item.url + index} className={`relative bg-muted overflow-hidden ${media.length === 3 && index === 0 ? "row-span-2" : ""}`}>
          <GridGalleryItem media={item} onClick={() => onOpen(index)} />
        </div>
      ))}
    </div>
  );
}

function cornerClass(compact: boolean) {
  return compact ? "rounded-[8px]" : "rounded-2xl";
}

/** A single photo or video at its own proportions, capped in height. */
function SingleMedia({ media, compact, onOpen }: { media: Media; compact: boolean; onOpen: () => void }) {
  const [isError, setIsError] = useState(false);
  const isVideo = media.type === "video";
  const maxHeight = compact ? "max-h-[320px]" : "max-h-[560px]";

  if (isError) {
    return <MediaError className={`mt-3 ${cornerClass(compact)} aspect-[4/3] ${maxHeight}`} onRetry={() => setIsError(false)} />;
  }

  return (
    <div className="mt-3 flex">
      <button
        type="button"
        onClick={onOpen}
        aria-label={isVideo ? "播放视频" : "查看图片"}
        className={`relative group block max-w-full overflow-hidden ${cornerClass(compact)} border border-border bg-muted cursor-pointer`}
      >
        <MediaPreview
          media={media}
          onError={() => setIsError(true)}
          className={`block w-auto h-auto max-w-full ${maxHeight} object-contain`}
        />
        <div className={`absolute inset-0 transition-colors pointer-events-none ${
          isVideo ? "bg-black/10 group-hover:bg-black/20" : "bg-black/0 group-hover:bg-black/10"
        }`} />
        {isVideo && <PlayBadge />}
      </button>
    </div>
  );
}

/**
 * One item at its own proportions. In the carousel it takes the row height;
 * in a "row" it shares the width with its neighbours in proportion to its
 * shape, so every item ends up the same height and nothing is cropped.
 */
function ProportionalItem({
  media,
  index,
  total,
  compact,
  variant,
  onOpen,
}: {
  media: Media;
  index: number;
  total: number;
  compact: boolean;
  variant: "carousel" | "row";
  onOpen: () => void;
}) {
  const [isError, setIsError] = useState(false);
  const [measuredRatio, setMeasuredRatio] = useState<number | null>(null);
  const isVideo = media.type === "video";
  const ratio = clampRatio(knownRatio(media) ?? measuredRatio ?? FALLBACK_RATIO);

  const handleSize = useCallback((width: number, height: number) => {
    if (width > 0 && height > 0) setMeasuredRatio(width / height);
  }, []);

  const corner = cornerClass(compact);

  return (
    <div
      data-carousel-item={variant === "carousel" ? "" : undefined}
      className={variant === "carousel" ? "relative h-full shrink-0 snap-start" : "relative min-w-0"}
      style={variant === "carousel" ? { aspectRatio: ratio } : { aspectRatio: ratio, flex: `${ratio} 1 0%` }}
    >
      {isError ? (
        <MediaError className={corner} onRetry={() => setIsError(false)} />
      ) : (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${isVideo ? "播放视频" : "查看图片"}（第 ${index + 1} 张，共 ${total} 张）`}
          className={`relative group block w-full h-full overflow-hidden ${corner} border border-border bg-muted cursor-pointer`}
        >
          <MediaPreview
            media={media}
            onError={() => setIsError(true)}
            onSize={knownRatio(media) ? undefined : handleSize}
            className="w-full h-full object-cover"
          />
          <div className={`absolute inset-0 transition-colors pointer-events-none ${
            isVideo ? "bg-black/10 group-hover:bg-black/20" : "bg-black/0 group-hover:bg-black/10"
          }`} />
          {isVideo && <PlayBadge />}
        </button>
      )}
    </div>
  );
}

const arrowClassName = "absolute top-1/2 z-10 -translate-y-1/2 flex size-10 items-center justify-center rounded-full bg-black/65 text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-black/80 cursor-pointer [@media(pointer:coarse)]:hidden";

/** Photos side by side at their own proportions, scrolled sideways like X. */
function CarouselGallery({ media, compact, onOpen }: { media: Media[]; compact: boolean; onOpen: (index: number) => void }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ canScrollLeft: false, canScrollRight: false, activeIndex: 0 });

  const update = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const left = scroller.scrollLeft;
    const canScrollLeft = left > 1;
    const canScrollRight = left < maxScroll - 1;
    const items = Array.from(scroller.querySelectorAll<HTMLElement>("[data-carousel-item]"));
    let activeIndex = items.length - 1;
    if (canScrollRight) {
      // The item whose start is closest to the left edge is the current one.
      activeIndex = items.reduce((best, item, index) => (
        Math.abs(item.offsetLeft - left) < Math.abs(items[best].offsetLeft - left) ? index : best
      ), 0);
    }
    setState((current) => (
      current.canScrollLeft === canScrollLeft
      && current.canScrollRight === canScrollRight
      && current.activeIndex === activeIndex
        ? current
        : { canScrollLeft, canScrollRight, activeIndex }
    ));
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    schedule();
    scroller.addEventListener("scroll", schedule, { passive: true });
    // Items change width as images report their size, so watch them too.
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    scroller.querySelectorAll("[data-carousel-item]").forEach((item) => observer.observe(item));
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      observer.disconnect();
    };
  }, [media, update]);

  const scrollByItem = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const left = scroller.scrollLeft;
    const starts = Array.from(scroller.querySelectorAll<HTMLElement>("[data-carousel-item]"), (item) => item.offsetLeft);
    const target = direction > 0
      ? starts.find((start) => start > left + 1)
      : starts.filter((start) => start < left - 1).pop();
    scroller.scrollTo({
      left: target ?? left + direction * scroller.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const isScrollable = state.canScrollLeft || state.canScrollRight;
  const height = compact
    ? "h-[200px] sm:h-[220px]"
    : "h-[clamp(220px,65vw,340px)] sm:h-[360px] lg:h-[400px]";

  return (
    <div className="relative mt-3">
      <div
        ref={scrollerRef}
        role="group"
        aria-label={`${media.length} 张媒体，可左右滑动`}
        className={`relative flex gap-2 overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain motion-safe:scroll-smooth scrollbar-hide ${height}`}
      >
        {media.map((item, index) => (
          <ProportionalItem
            key={item.url + index}
            media={item}
            index={index}
            total={media.length}
            compact={compact}
            variant="carousel"
            onOpen={() => onOpen(index)}
          />
        ))}
      </div>

      {state.canScrollLeft && (
        <button type="button" aria-label="上一张" onClick={() => scrollByItem(-1)} className={`${arrowClassName} left-2`}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
      )}
      {state.canScrollRight && (
        <button type="button" aria-label="下一张" onClick={() => scrollByItem(1)} className={`${arrowClassName} right-2`}>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      )}
      {isScrollable && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium tabular-nums text-white"
        >
          {state.activeIndex + 1} / {media.length}
        </div>
      )}
    </div>
  );
}

/** Two photos side by side across the full width, as X shows them in a quote. */
function PairRow({ media, compact, onOpen }: { media: Media[]; compact: boolean; onOpen: (index: number) => void }) {
  return (
    <div className="mt-3 flex gap-2">
      {media.map((item, index) => (
        <ProportionalItem
          key={item.url + index}
          media={item}
          index={index}
          total={media.length}
          compact={compact}
          variant="row"
          onOpen={() => onOpen(index)}
        />
      ))}
    </div>
  );
}

export default function ImageGallery({ media, layout = "carousel", compact = false }: ImageGalleryProps) {
  const lightbox = useLightbox();

  if (!media || media.length === 0) return null;

  const open = (index: number) => void lightbox.open(media, index);

  return (
    <div onPointerEnter={lightbox.preload}>
      {layout === "grid"
        ? <GridGallery media={media} onOpen={open} />
        : media.length === 1
          ? <SingleMedia media={media[0]} compact={compact} onOpen={() => open(0)} />
          : compact && media.length === 2
            ? <PairRow media={media} compact={compact} onOpen={open} />
            : <CarouselGallery media={media} compact={compact} onOpen={open} />}
    </div>
  );
}
