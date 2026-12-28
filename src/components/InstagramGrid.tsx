"use client";

import { useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
import { Layers, X, ChevronLeft, ChevronRight, Loader2, Play, AlertCircle } from "lucide-react";
import CarouselPageIndicator from "@/components/CarouselPageIndicator";
import InstagramVideoPlayer from "@/components/InstagramVideoPlayer";
import RichText from "@/components/RichText";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { InstagramMediaItem, InstagramPost } from "@/lib/api";
import { formatArchiveDate } from "@/lib/archive-date";
import { FRAME_CROP } from "@/lib/frame-crop";
import { cn } from "@/lib/utils";
import { useArchiveDialog } from "./useArchiveDialog";
import closeStyles from "./ArchiveDialogClose.module.css";

interface UserData {
  screen_name: string;
  avatar: string;
  name: string;
}

interface InstagramGridProps {
  posts: InstagramPost[];
  userData: UserData;
  initialPostId?: string;
  reels: boolean;
}

interface MediaFrameSize {
  width: number;
  height: number;
}

const DESKTOP_DIALOG_BREAKPOINT = 1024;
const DETAILS_PANEL_WIDTH = 350;
const MAX_DIALOG_WIDTH = 1200;
const STACKED_MIN_DIALOG_WIDTH = 420;
const DESKTOP_MIN_MEDIA_HEIGHT = 420;
const MOBILE_MIN_MEDIA_HEIGHT = 300;

export function getInstagramPostElementId(postId: string) {
  return `ig-post-${postId}`;
}

// Mirror the open post in the URL (?post=<id>) without a server round trip,
// so the address bar can be copied as a direct link to the post.
function syncPostParam(postId: string | null, reels: boolean) {
  const url = new URL(window.location.href);
  if (reels) url.searchParams.set("tab", "reels");
  if (postId) url.searchParams.set("post", postId);
  else url.searchParams.delete("post");
  if (url.href !== window.location.href) {
    window.history.replaceState(null, "", url);
  }
}

function getPostMedia(post: InstagramPost): InstagramMediaItem[] {
  if (post.media?.length) return post.media;
  return post.images.map((url) => ({
    type: /\.(?:mp4|mov|m4v)(?:$|[?#])/i.test(url) ? "video" : "image",
    url,
  }));
}

function GridItem({ post, onClick, reels }: { post: InstagramPost; onClick: (button: HTMLButtonElement) => void; reels: boolean }) {
  const [isError, setIsError] = useState(false);
  const media = getPostMedia(post);
  const firstMedia = media[0];
  const previewUrl = firstMedia?.type === "video" ? firstMedia.poster : firstMedia?.url;
  const hasVideo = media.some((item) => item.type === "video");
  const aspectRatio = reels ? "aspect-[9/16]" : "aspect-square";

  if (isError) {
    return (
      <div className={cn("w-full bg-muted flex flex-col items-center justify-center text-muted-foreground p-2 text-center border border-border rounded-xl font-sans", aspectRatio)}>
        <AlertCircle size={16} aria-hidden="true" className="mb-2" />
        <span className="text-sm">媒体加载失败</span>
        <button type="button" onClick={() => setIsError(false)} className="control-size mt-2 rounded-lg px-3 text-sm underline">重试</button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => onClick(event.currentTarget)}
      aria-label={`查看 ${formatArchiveDate(post.date)} 发布的 Instagram ${reels ? "Reel" : "帖子"}`}
      className={cn("group relative w-full overflow-hidden rounded-xl border border-border bg-muted cursor-pointer motion-safe:transition-transform motion-safe:active:scale-[0.97]", aspectRatio)}
    >
      <img
        src={previewUrl}
        alt=""
        loading="lazy"
        onError={() => setIsError(true)}
        // The transform stacks with the hover zoom, which uses the scale property.
        className={cn("h-full w-full object-cover transition-transform motion-safe:group-hover:scale-105", post.framed && FRAME_CROP)}
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
      <div className="absolute top-2 right-2 flex gap-2 z-10">
        {media.length > 1 && (
          <div className="bg-white/90 dark:bg-black/60 p-2 rounded-lg shadow-sm">
            <Layers size={14} className="text-foreground dark:text-white" />
          </div>
        )}
        {hasVideo && (
          <div className="bg-white/90 dark:bg-black/60 p-2 rounded-lg shadow-sm">
            <Play size={14} className="text-foreground dark:text-white fill-current" />
          </div>
        )}
      </div>
    </button>
  );
}

export default function InstagramGrid({ posts, userData, initialPostId, reels }: InstagramGridProps) {
  // Deep link (?post=<id>): start with that post's dialog open. Its tile is
  // scrolled into view and flashed when the dialog is closed.
  const [selection, setSelection] = useState<InstagramPost | null>(
    () => posts.find((post) => post.id === initialPostId) ?? null,
  );
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);
  const [isMediaLoading, setIsMediaLoading] = useState(false);
  const [mediaFrameSize, setMediaFrameSize] = useState<MediaFrameSize | null>(null);
  const [dialogWidth, setDialogWidth] = useState<number | null>(null);
  const highlightOnCloseRef = useRef<string | null>(selection?.id ?? null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const mediaFrameRef = useRef<HTMLDivElement>(null);

  const { rendered: selectedPost, panelRef, phase, requestClose, swapped } = useArchiveDialog<InstagramPost, HTMLDivElement>(
    selection, (_, requested) => {
      if (requested) {
        setSelection(null);
        syncPostParam(null, reels);
      }
      const highlightId = highlightOnCloseRef.current;
      highlightOnCloseRef.current = null;
      if (!highlightId) return;
      const element = document.getElementById(getInstagramPostElementId(highlightId));
      element?.scrollIntoView({ block: "center", behavior: "auto" });
      element?.classList.add("highlight-pulse");
      setTimeout(() => element?.classList.remove("highlight-pulse"), 2000);
    },
  );

  const resetMedia = () => {
    setCurrentImgIndex(0);
    setHasMoved(false);
    setIsMediaLoading(false);
    setMediaFrameSize(null);
    setDialogWidth(null);
  };

  const openPost = (post: InstagramPost, button: HTMLButtonElement) => {
    triggerRef.current = button;
    resetMedia();
    setSelection(post);
    syncPostParam(post.id, reels);
  };

  useEffect(() => {
    function restorePost() {
      const id = new URL(window.location.href).searchParams.get("post");
      const post = posts.find((entry) => entry.id === id) ?? null;
      if (post === selection) return;
      if (post) resetMedia();
      setSelection(post);
    }
    window.addEventListener("popstate", restorePost);
    return () => window.removeEventListener("popstate", restorePost);
  }, [posts, selection]);

  const handleMediaDimensions = (naturalWidth: number, naturalHeight: number) => {
    if (naturalWidth <= 0 || naturalHeight <= 0) return;
    const isDesktop = window.innerWidth >= DESKTOP_DIALOG_BREAKPOINT;
    const maxDialogWidth = isDesktop
      ? Math.min(window.innerWidth * 0.9, MAX_DIALOG_WIDTH)
      : window.innerWidth * 0.95;
    const maxMediaWidth = isDesktop
      ? maxDialogWidth - DETAILS_PANEL_WIDTH
      : maxDialogWidth;
    const maxMediaHeight = window.innerHeight * (isDesktop ? 0.9 : 0.55);
    const scale = Math.min(
      maxMediaWidth / naturalWidth,
      maxMediaHeight / naturalHeight,
      1,
    );
    const fittedWidth = Math.round(naturalWidth * scale);
    const fittedHeight = Math.round(naturalHeight * scale);
    const minimumMediaHeight = Math.min(
      isDesktop ? DESKTOP_MIN_MEDIA_HEIGHT : MOBILE_MIN_MEDIA_HEIGHT,
      maxMediaHeight,
    );
    const nextDialogWidth = isDesktop
      ? Math.round(Math.min(fittedWidth + DETAILS_PANEL_WIDTH, maxDialogWidth))
      : Math.round(Math.min(
        maxDialogWidth,
        Math.max(fittedWidth, Math.min(STACKED_MIN_DIALOG_WIDTH, maxDialogWidth)),
      ));
    const nextSize = {
      width: isDesktop ? fittedWidth : nextDialogWidth,
      height: Math.round(Math.max(fittedHeight, minimumMediaHeight)),
    };
    if (nextSize.width > 0 && nextSize.height > 0) {
      setMediaFrameSize((current) => (
        current?.width === nextSize.width && current.height === nextSize.height
          ? current
          : nextSize
      ));
      setDialogWidth(nextDialogWidth);
    }
    setIsMediaLoading(false);
  };

  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    handleMediaDimensions(
      image.naturalWidth || image.offsetWidth,
      image.naturalHeight || image.offsetHeight,
    );
  };

  const handleMediaError = () => {
    setIsMediaLoading(false);
  };

  const paginate = (newDirection: number, trigger: HTMLButtonElement) => {
    const newIndex = currentImgIndex + newDirection;
    const mediaCount = selectedPost ? getPostMedia(selectedPost).length : 0;
    if (newIndex >= 0 && newIndex < mediaCount) {
      if ((newIndex === 0 || newIndex === mediaCount - 1) && document.activeElement === trigger) {
        mediaFrameRef.current?.focus({ preventScroll: true });
      }
      setIsMediaLoading(true);
      setHasMoved(true);
      setCurrentImgIndex(newIndex);
    }
  };

  const selectedMedia = selectedPost ? getPostMedia(selectedPost) : [];
  const currentMedia = selectedMedia[currentImgIndex];

  return (
    <>
      <div className="grid grid-cols-3 gap-2 md:gap-4 py-4 font-sans">
        {posts.map((post) => (
          <div key={post.id} id={getInstagramPostElementId(post.id)} className="scroll-mt-24 rounded-xl">
            <GridItem post={post} onClick={(button) => openPost(post, button)} reels={reels} />
          </div>
        ))}
      </div>

      <Dialog open={Boolean(selectedPost)} onOpenChange={(open) => { if (!open) requestClose(); }}>
        {selectedPost && (
          <DialogContent
            ref={panelRef}
            archivePhase={phase}
            showCloseButton={false}
            overlayClassName="bg-white/60 dark:bg-black/80"
            className="w-[var(--instagram-dialog-width,95vw)] max-w-[95vw] sm:max-w-[95vw] lg:w-[var(--instagram-dialog-width,90vw)] lg:max-w-[1200px] max-h-[90vh] p-0 gap-0 bg-transparent dark:bg-transparent ring-0 rounded-2xl dark:ring-0"
            style={dialogWidth ? { "--instagram-dialog-width": `${dialogWidth}px` } as CSSProperties : undefined}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const tile = document.getElementById(getInstagramPostElementId(selectedPost.id))?.querySelector("button");
              (triggerRef.current ?? tile)?.focus({ preventScroll: true });
              triggerRef.current = null;
            }}
          >
            <DialogTitle className="sr-only">{formatArchiveDate(selectedPost.date)}发布的 Instagram {reels ? "Reel" : "帖子"}</DialogTitle>

            <div
              className="flex max-h-[90vh] w-full max-w-full flex-col overflow-x-hidden overflow-y-auto rounded-2xl bg-white shadow-sm dark:bg-card lg:h-[var(--instagram-media-height,90vh)] lg:min-h-0 lg:flex-row lg:overflow-hidden"
              style={mediaFrameSize ? { "--instagram-media-height": `${mediaFrameSize.height}px` } as CSSProperties : undefined}
            >
              <div
                ref={mediaFrameRef}
                tabIndex={-1}
                role="group"
                aria-label="帖子媒体"
                className="relative flex min-h-[300px] w-full shrink-0 items-center justify-center overflow-hidden bg-muted transition-none focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent dark:bg-muted lg:min-h-0 lg:min-w-0 lg:flex-1 lg:max-w-[min(calc(90vw-350px),850px)]"
                style={mediaFrameSize ?? undefined}
              >

                  {isMediaLoading && (
                    <div data-archive-media-swap
                      className="absolute inset-0 flex items-center justify-center z-20 bg-muted/50 dark:bg-muted/50"
                    >
                      <Loader2 size={32} className="animate-spin text-muted-foreground" />
                    </div>
                  )}

                  {currentMedia && (
                    <div
                      key={`${currentImgIndex}-${currentMedia.url}`}
                      data-archive-media-swap={hasMoved || swapped ? "" : undefined}
                      className="relative flex h-full w-full items-center justify-center"
                    >
                      {currentMedia.type === "video" ? (
                        <InstagramVideoPlayer
                          src={currentMedia.url}
                          poster={currentMedia.poster}
                          onLoadedMetadata={handleMediaDimensions}
                          onError={handleMediaError}
                        />
                      ) : (
                        <img
                          src={currentMedia.url}
                          alt=""
                          onLoad={handleImageLoad}
                          onError={handleMediaError}
                          className="relative block h-auto w-auto max-h-[55vh] max-w-full object-contain lg:max-h-[90vh]"
                        />
                      )}
                    </div>
                  )}

                {selectedMedia.length > 1 && (
                  <div className="absolute inset-0 flex items-center justify-between px-4 z-30 pointer-events-none">
                    <button
                      onClick={(e) => { e.stopPropagation(); paginate(-1, e.currentTarget); }}
                      aria-label="上一项媒体"
                      disabled={currentImgIndex === 0}
                      className={`icon-control p-2 rounded-full bg-white/90 dark:bg-black/50 text-foreground shadow-md pointer-events-auto transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:hover:scale-110 ${currentImgIndex === 0 ? 'opacity-0 cursor-default' : 'opacity-100'}`}
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); paginate(1, e.currentTarget); }}
                      aria-label="下一项媒体"
                      disabled={currentImgIndex === selectedMedia.length - 1}
                      className={`icon-control p-2 rounded-full bg-white/90 dark:bg-black/50 text-foreground shadow-md pointer-events-auto transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:hover:scale-110 ${currentImgIndex === selectedMedia.length - 1 ? 'opacity-0 cursor-default' : 'opacity-100'}`}
                    >
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                )}
                {selectedMedia.length > 1 ? (
                  <CarouselPageIndicator items={selectedMedia} activeIndex={currentImgIndex} aboveControls={currentMedia?.type === "video"} />
                ) : null}
              </div>

              <div
                className="flex w-full shrink-0 flex-col bg-white dark:bg-card lg:h-full lg:min-h-0 lg:w-[350px]"
              >
                <div className="flex shrink-0 items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-muted border border-border shrink-0">
                      <img src={userData.avatar} alt="" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-sm font-bold text-foreground tracking-tight">
                      {userData.screen_name}
                    </span>
                  </div>
                  <button onClick={requestClose} aria-label={reels ? "关闭 Reel" : "关闭 Instagram 帖子"} className={`${closeStyles.focusRing} icon-control relative p-2 hover:bg-muted dark:hover:bg-muted rounded-md transition text-muted-foreground`}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>

                <div
                  className="custom-scrollbar min-h-[150px] flex-1 overflow-y-auto overscroll-contain bg-white p-5 dark:bg-card lg:min-h-0"
                >
                  <div className="flex gap-3 items-start font-sans">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-muted shrink-0 mt-1 border border-border">
                      <img src={userData.avatar} alt="" className="w-full h-full object-cover" />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                      <p className="text-sm leading-relaxed text-foreground dark:text-muted-foreground whitespace-pre-wrap">
                        <span className="font-bold mr-2 text-foreground">
                          {userData.screen_name}
                        </span>
                        <RichText
                          text={selectedPost.text}
                          platform="instagram"
                          className="inline"
                        />
                      </p>
                      <time dateTime={selectedPost.date} className="text-xs font-mono text-muted-foreground">
                        {formatArchiveDate(selectedPost.date)}
                      </time>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--border); border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--border); }

      `}</style>
    </>
  );
}
