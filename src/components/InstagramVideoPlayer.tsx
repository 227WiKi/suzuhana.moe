"use client";

// Set the shared language before Media Chrome initializes its shadow tooltips and error labels.
import "@/lib/media-chrome-language";
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import {
  MediaControlBar,
  MediaController,
  MediaFullscreenButton,
  MediaLoadingIndicator,
  MediaMuteButton,
  MediaPipButton,
  MediaPlayButton,
  MediaTimeDisplay,
  MediaTimeRange,
  MediaVolumeRange,
} from "media-chrome/react";
import {
  AlertCircle,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";

interface InstagramVideoPlayerProps {
  src: string;
  poster?: string;
  onLoadedMetadata?: (width: number, height: number) => void;
  onLoadedData?: (video: HTMLVideoElement) => void;
  onError?: () => void;
  variant?: "instagram" | "neutral";
  objectFit?: "contain" | "cover";
  preload?: "metadata" | "auto";
  audio?: boolean;
  autoPlay?: boolean;
}

const playerStyle = {
  "--media-primary-color": "var(--media-foreground)",
  "--media-secondary-color": "transparent",
  "--media-control-background": "transparent",
  "--media-control-hover-background": "var(--media-control-hover)",
  "--media-control-padding": "12px",
  "--media-button-padding": "12px",
  "--media-control-height": "16px",
  "--media-button-icon-width": "16px",
  "--media-button-icon-height": "16px",
  "--media-font-family": "var(--font-sans)",
  "--media-font-size": "12px",
  "--media-font-weight": "700",
  "--media-range-track-height": "4px",
  "--media-range-track-border-radius": "999px",
  "--media-range-track-background": "var(--media-track)",
  "--media-range-bar-color": "var(--media-foreground)",
  "--media-range-thumb-background": "var(--media-foreground)",
  "--media-range-thumb-width": "8px",
  "--media-range-thumb-height": "8px",
  "--media-range-thumb-box-shadow": "none",
  "--media-loading-indicator-icon-width": "32px",
  "--media-loading-indicator-icon-height": "32px",
  "--media-loading-indicator-transition-delay": "0ms",
  "--media-control-transition-in": "opacity var(--archive-motion-fast) var(--archive-motion-enter)",
  "--media-control-transition-out": "opacity var(--archive-motion-fast-exit) var(--archive-motion-exit)",
  "--media-focus-box-shadow": "inset 0 0 0 2px var(--media-focus)",
} as CSSProperties;

const outlineIconStyle = { fill: "none" } as CSSProperties;

export default function InstagramVideoPlayer({
  src,
  poster,
  onLoadedMetadata,
  onLoadedData,
  onError,
  variant = "instagram",
  objectFit = "contain",
  preload = "metadata",
  audio = false,
  autoPlay = false,
}: InstagramVideoPlayerProps) {
  const isNeutral = variant === "neutral";
  const [hasError, setHasError] = useState(false);
  const [centerVisible, setCenterVisible] = useState(!autoPlay);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const reportMetadata = useEffectEvent((video: HTMLVideoElement) => {
    onLoadedMetadata?.(video.videoWidth, video.videoHeight);
  });
  const reportError = useEffectEvent(() => {
    setHasError(true);
    onError?.();
  });

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  };

  useEffect(() => {
    const media = audio ? audioRef.current : videoRef.current;
    if (!media) return;

    const handleMetadata = () => {
      if (media instanceof HTMLVideoElement) reportMetadata(media);
    };

    media.addEventListener("loadedmetadata", handleMetadata);
    media.addEventListener("error", reportError);
    if (media.readyState >= HTMLMediaElement.HAVE_METADATA) handleMetadata();
    if (media.error) reportError();

    let active = true;
    if (autoPlay && media instanceof HTMLVideoElement) {
      void media.play().catch(() => {
        if (active && media.paused) setCenterVisible(true);
      });
    }

    return () => {
      active = false;
      media.removeEventListener("loadedmetadata", handleMetadata);
      media.removeEventListener("error", reportError);
      media.pause();
    };
  }, [src, hasError, audio, autoPlay]);

  if (hasError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-950 text-sm text-muted-foreground">
        <AlertCircle size={16} aria-hidden="true" />
        <span role="status">{isNeutral ? "播放失败" : "视频无法加载"}</span>
        <button type="button" onClick={() => { setCenterVisible(!autoPlay); setHasError(false); }} className="control-size mt-2 rounded-lg px-3 underline">重试</button>
      </div>
    );
  }

  return (
    <MediaController
      audio={audio || undefined}
      // The React wrapper sets audio after the controller assigns its initial name.
      ref={audio ? (controller) => controller?.setAttribute("aria-label", "音频播放器") : undefined}
      lang="zh-CN"
      data-neutral-player={isNeutral ? "" : undefined}
      data-center-play-visible={centerVisible ? "" : undefined}
      noMutedPref={isNeutral}
      noVolumePref={isNeutral}
      className="group relative block h-full w-full overflow-hidden bg-zinc-950 font-sans"
      style={playerStyle}
    >
      {audio ? (
        <audio ref={audioRef} slot="media" src={src} preload="none" suppressHydrationWarning />
      ) : (
        <>
          <video
            // Media Chrome can assign tabindex before React hydrates a deep link.
            suppressHydrationWarning
            ref={videoRef}
            slot="media"
            src={src}
            poster={poster}
            preload={preload}
            onLoadedData={onLoadedData ? (event) => onLoadedData(event.currentTarget) : undefined}
            onPlay={({ currentTarget }) => {
              const player = currentTarget.closest("media-controller");
              if (player?.querySelector(".instagram-video-center-play") === document.activeElement) {
                player.querySelector<HTMLElement>("media-control-bar media-play-button")?.focus({ preventScroll: true });
              }
              setCenterVisible(false);
            }}
            onPause={() => setCenterVisible(true)}
            onEnded={() => setCenterVisible(true)}
            playsInline
            className={`h-full w-full ${objectFit === "cover" ? "object-cover object-center" : "object-contain"}`}
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label="播放或暂停视频"
            onClick={togglePlayback}
            className="absolute inset-0 z-10 cursor-pointer bg-transparent outline-none"
          />
          <MediaLoadingIndicator className="instagram-video-loading pointer-events-none absolute inset-0 m-auto h-12 w-12 rounded-full border border-white/10 bg-black/35 p-2 shadow-sm">
            <LoaderCircle slot="icon" size={32} className="motion-safe:animate-spin" aria-hidden="true" />
          </MediaLoadingIndicator>

          <MediaPlayButton
            inert={!centerVisible}
            className={`instagram-video-center-play absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 p-4 shadow-sm ${isNeutral ? "bg-black/50 text-white hover:bg-black/80" : "bg-brand-instagram text-brand-instagram-foreground hover:bg-white"}`}
            style={isNeutral ? undefined : { "--media-primary-color": "var(--brand-instagram-foreground)" } as CSSProperties}
          >
            <Play slot="play" size={24} strokeWidth={2.2} style={{ fill: "currentColor" }} />
            <Pause slot="pause" size={24} strokeWidth={2.2} style={{ fill: "currentColor" }} />
          </MediaPlayButton>
        </>
      )}

      <MediaControlBar className={audio
        ? "flex h-full items-center gap-1 bg-zinc-950 px-2 text-white"
        : "instagram-video-controls absolute inset-x-3 bottom-3 z-30 flex control-size items-center gap-1 rounded-xl border border-white/15 bg-zinc-950/75 px-2 text-white shadow-sm transition-[opacity,transform] sm:inset-x-4 sm:bottom-4 sm:px-2"}>
        <MediaPlayButton className="rounded-lg">
          <Play slot="play" size={16} strokeWidth={2.2} style={{ fill: "currentColor" }} />
          <Pause slot="pause" size={16} strokeWidth={2.2} style={{ fill: "currentColor" }} />
        </MediaPlayButton>
        <MediaTimeDisplay
          showDuration
          noToggle
          className="hidden whitespace-nowrap font-mono text-xs font-bold tabular-nums text-white/75 sm:inline-flex"
        />
        <MediaTimeRange className="min-w-16 flex-1" />
        <div className="instagram-video-volume flex shrink-0 items-center">
          <MediaMuteButton className="rounded-lg">
            <VolumeX slot="off" size={16} strokeWidth={2} style={outlineIconStyle} />
            <Volume1 slot="low" size={16} strokeWidth={2} style={outlineIconStyle} />
            <Volume2 slot="medium" size={16} strokeWidth={2} style={outlineIconStyle} />
            <Volume2 slot="high" size={16} strokeWidth={2} style={outlineIconStyle} />
          </MediaMuteButton>
          <MediaVolumeRange className="instagram-video-volume-range" />
        </div>
        {!audio && (
          <>
            <MediaPipButton className="hidden rounded-lg sm:inline-flex">
              <PictureInPicture2 slot="enter" size={16} strokeWidth={2} style={outlineIconStyle} />
              <PictureInPicture2 slot="exit" size={16} strokeWidth={2} style={outlineIconStyle} />
            </MediaPipButton>
            <MediaFullscreenButton className="rounded-lg">
              <Maximize slot="enter" size={16} strokeWidth={2} style={outlineIconStyle} />
              <Minimize slot="exit" size={16} strokeWidth={2} style={outlineIconStyle} />
            </MediaFullscreenButton>
          </>
        )}
      </MediaControlBar>

      <style jsx global>{`
        .instagram-video-loading {
          opacity: 0;
          transition: none;
        }

        media-controller:not([data-center-play-visible]) .instagram-video-loading[medialoading]:not([mediapaused]) {
          opacity: 1;
          animation: section-fade-in var(--archive-motion-fast) var(--archive-motion-enter) 500ms backwards;
        }

        .instagram-video-volume-range {
          display: none;
          width: 0;
          min-width: 0;
          overflow: hidden;
          pointer-events: none;
          opacity: 0;
          transition: width var(--archive-motion-fast) var(--archive-motion-enter),
            opacity var(--archive-motion-fast) var(--archive-motion-enter);
        }

        @media (min-width: 1024px) {
          .instagram-video-volume-range {
            display: inline-flex;
          }

          .instagram-video-volume:hover > .instagram-video-volume-range,
          .instagram-video-volume:focus-within > .instagram-video-volume-range {
            width: 64px;
            pointer-events: auto;
            opacity: 1;
          }
        }

        media-controller > .instagram-video-center-play {
          opacity: 1;
          transition: opacity var(--archive-motion-fast) var(--archive-motion-enter);
        }

        media-controller:not([data-center-play-visible]) > .instagram-video-center-play {
          pointer-events: none;
          opacity: 0;
          transition-timing-function: var(--archive-motion-exit);
        }

        media-controller[userinactive]:not([mediapaused]) > .instagram-video-controls {
          pointer-events: none;
          opacity: 0;
          transition-duration: var(--archive-motion-fast-exit);
          transition-timing-function: var(--archive-motion-exit);
        }

        @media (prefers-reduced-motion: no-preference) {
          media-controller[userinactive]:not([mediapaused]) > .instagram-video-controls {
            transform: translateY(8px);
          }
        }

        media-controller[data-neutral-player][userinactive]:focus-within > .instagram-video-controls {
          pointer-events: auto;
          opacity: 1;
          transform: none;
          transition-duration: var(--archive-motion-fast);
          transition-timing-function: var(--archive-motion-enter);
        }

        media-controller[userinactive]:not([mediapaused]) > .instagram-video-scrim {
          opacity: 0;
        }

        @media (prefers-reduced-motion: reduce) {
          .instagram-video-loading {
            /* Keep the buffering debounce so it cannot overlap the play button. */
            animation-delay: 500ms !important;
          }

          .instagram-video-volume-range {
            transition-property: opacity;
          }
        }
      `}</style>
    </MediaController>
  );
}
