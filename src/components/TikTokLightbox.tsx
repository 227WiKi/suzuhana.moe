"use client";

import type { TikTokPost, TikTokUser } from "@/lib/api";
import { ChevronLeft, ChevronRight, Eye, Heart, MessageCircle, Music2, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import ArchiveDetailMedia from "./ArchiveDetailMedia";
import CarouselPageIndicator from "./CarouselPageIndicator";
import InstagramVideoPlayer from "./InstagramVideoPlayer";
import RichText from "./RichText";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { useArchiveDialog } from "./useArchiveDialog";
import closeStyles from "./ArchiveDialogClose.module.css";
import ArchiveMetric from "./ArchiveMetric";
import styles from "./TikTokLightbox.module.css";

const formatCount = new Intl.NumberFormat("zh-CN");
const formatDate = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });
const controlClass = "icon-control shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";
const imageControl = `${controlClass} absolute top-1/2 z-40 -translate-y-1/2 bg-black/70 hover:bg-black/90 focus-visible:outline-white`;
// At 9:10 or wider, preserve the whole frame inside the tall player.
const containFromRatio = 0.9;

function TikTokPostMedia({ post, swapped }: { post: TikTokPost; swapped: boolean }) {
  const [imageIndex, setImageIndex] = useState(0);
  const [hasMoved, setHasMoved] = useState(swapped);
  const groupRef = useRef<HTMLDivElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const images = post.type === "slideshow" ? post.images ?? [] : [];
  const image = images[imageIndex];
  const isVideo = post.type === "video" && Boolean(post.video_url);
  const moveImage = (step: number) => {
    const nextIndex = imageIndex + step;
    if (nextIndex < 0 || nextIndex >= images.length) return;
    if ((nextIndex === 0 && document.activeElement === previousButton.current)
      || (nextIndex === images.length - 1 && document.activeElement === nextButton.current)) {
      groupRef.current?.focus({ preventScroll: true });
    }
    setHasMoved(true);
    setImageIndex(nextIndex);
  };

  return (
    <div
      ref={groupRef}
      role="group"
      tabIndex={images.length > 1 ? -1 : undefined}
      aria-label={image ? "作品图集" : "作品媒体"}
      className={`${styles.media} relative grid min-w-0 place-items-center overflow-hidden bg-zinc-950 text-white focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-white`}
      onKeyDown={(event) => {
        if (images.length < 2 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          moveImage(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      {isVideo && post.video_url ? (
        <div data-archive-media-swap={swapped ? "" : undefined} className="absolute inset-0">
          <ArchiveDetailMedia type="video" src={post.video_url} poster={post.poster_url} width={post.width} height={post.height} containFromRatio={containFromRatio} initialFit="contain" />
        </div>
      ) : image ? (
        <>
          <div key={imageIndex} data-archive-media-swap={hasMoved ? "" : undefined} className="absolute inset-0">
            <ArchiveDetailMedia type="image" src={image} alt={`第 ${imageIndex + 1} 张图片`} containFromRatio={containFromRatio} initialFit="contain" />
          </div>
          {imageIndex > 0 && (
            <button ref={previousButton} type="button" className={`${imageControl} left-2`} aria-label="上一张图片" onClick={() => moveImage(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
          )}
          {imageIndex < images.length - 1 && (
            <button ref={nextButton} type="button" className={`${imageControl} right-2`} aria-label="下一张图片" onClick={() => moveImage(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          )}
          {images.length > 1 && <CarouselPageIndicator items={images.map((url) => ({ url }))} activeIndex={imageIndex} />}
        </>
      ) : (
        <p className="p-8 text-center text-sm text-white/75">此作品的媒体文件无法播放。</p>
      )}
    </div>
  );
}

interface TikTokLightboxProps {
  post?: TikTokPost;
  user: TikTokUser;
  onClose: () => void;
  onRestoreFocus: (postId: string) => void;
}

export default function TikTokLightbox({ post: selection, user, onClose, onRestoreFocus }: TikTokLightboxProps) {
  const { panelRef, phase, rendered: post, requestClose, swapped } = useArchiveDialog<TikTokPost, HTMLDivElement>(
    selection, (_, requested) => { if (requested) onClose(); },
  );
  const closeButton = useRef<HTMLButtonElement>(null);
  const date = post?.date.slice(0, 10);
  const stats = [
    { label: "播放", count: post?.stats?.views, icon: Eye },
    { label: "点赞", count: post?.stats?.likes, icon: Heart },
    { label: "评论", count: post?.stats?.comments, icon: MessageCircle },
  ];
  const music = post?.music;
  const hasMusic = Boolean(music?.title || music?.author);

  return (
    <Dialog open={Boolean(post)} onOpenChange={(open) => { if (!open) requestClose(); }}>
      {post && (
        <DialogContent
          ref={panelRef}
          archivePhase={phase}
          lang="zh-CN"
          showCloseButton={false}
          overlayClassName="bg-black/80"
          className={`${styles.dialog} flex max-w-none flex-col gap-0 overflow-hidden overscroll-contain rounded-2xl p-0 ring-0 sm:max-w-none dark:ring-0`}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            closeButton.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onRestoreFocus(post.id);
          }}
        >
          <DialogTitle className="sr-only">作品详情</DialogTitle>
          <DialogDescription className="sr-only">按 Esc 键关闭。</DialogDescription>
          <DialogClose asChild>
            <button type="button" ref={closeButton} className={`${closeStyles.close} ${closeStyles.focusRing}`} aria-label="关闭作品详情">
              <X size={20} aria-hidden="true" />
            </button>
          </DialogClose>

          <div className={`${styles.layout} min-h-0`}>
            <TikTokPostMedia key={post.id} post={post} swapped={swapped} />
            <section key={`details-${post.id}`} aria-label="作品信息" tabIndex={0} className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent sm:px-6 md:pr-14">
              <div className="flex items-center gap-3">
                {user.avatar && (
                  <Image src={user.avatar} alt="" width={44} height={44} unoptimized className="size-11 shrink-0 rounded-full object-cover ring-1 ring-border" />
                )}
                <div className="min-w-0">
                  <p lang="ja" className="break-words text-sm font-bold">{user.name}</p>
                  <p className="mt-0.5 break-all text-xs text-muted-foreground">@{user.screen_name}</p>
                </div>
              </div>
              {post.text && (
                <p lang="ja" className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  <RichText text={post.text} platform="tiktok" mentions={post.mentions} />
                </p>
              )}
              {date && (
                <time dateTime={date} className="block text-xs text-muted-foreground">
                  {formatDate.format(new Date(`${date}T00:00:00Z`))}
                </time>
              )}
              {(hasMusic || post.audio_url) && (
                <div className="flex items-start gap-2 break-words text-sm">
                  <Music2 size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {hasMusic ? <><span className="sr-only">配乐：</span>{music?.title || music?.author}</> : "原声"}
                    </p>
                    {music?.title && music.author && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{music.author}</p>
                    )}
                  </div>
                </div>
              )}
              {post.type === "slideshow" && post.audio_url && (
                <div className="h-12 overflow-hidden rounded-lg">
                  <InstagramVideoPlayer src={post.audio_url} variant="neutral" audio />
                </div>
              )}
              {stats.some(({ count }) => count !== undefined) && (
                <dl className="flex flex-wrap gap-x-4 gap-y-2 pt-4">
                  {stats.map(({ label, count, icon: Icon }) => count !== undefined && (
                    <ArchiveMetric key={label} Icon={Icon} label={label} value={formatCount.format(count)} definition />
                  ))}
                </dl>
              )}
            </section>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
