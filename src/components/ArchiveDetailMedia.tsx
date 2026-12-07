"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import InstagramVideoPlayer from "./InstagramVideoPlayer";
import styles from "./ArchiveDetailMedia.module.css";

type Fit = "contain" | "cover";

interface ArchiveDetailMediaProps {
  type: "image" | "video";
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
  containFromRatio?: number;
  initialFit?: Fit;
  children?: ReactNode;
}

function getMediaFit(width?: number, height?: number, containFromRatio?: number): Fit | undefined {
  if (!width || !height || width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) return;
  return (containFromRatio === undefined ? width > height : width / height >= containFromRatio) ? "contain" : "cover";
}

export default function ArchiveDetailMedia({
  type, src, alt = "", width, height, poster, containFromRatio, initialFit = "cover", children,
}: ArchiveDetailMediaProps) {
  const [measuredFit, setMeasuredFit] = useState<Fit>();
  const [posterFailed, setPosterFailed] = useState(false);
  const frameRef = useRef<HTMLCanvasElement>(null);
  const fit = measuredFit ?? getMediaFit(width, height, containFromRatio) ?? initialFit;
  const contain = fit === "contain";
  const cover = posterFailed ? undefined : poster || undefined;
  const measure = (width: number, height: number) => setMeasuredFit(getMediaFit(width, height, containFromRatio));

  return (
    <div className={`${styles.frame} absolute inset-0`}>
      {type === "image" ? (
        <>
          {contain && <Image src={src} alt="" fill unoptimized loading="eager" className={styles.mediaBackdrop} />}
          <Image
            src={src}
            alt={alt}
            fill
            unoptimized
            loading="eager"
            className={contain ? "object-contain object-center" : "object-cover object-center"}
            onLoad={({ currentTarget }) => measure(currentTarget.naturalWidth, currentTarget.naturalHeight)}
          />
        </>
      ) : (
        <>
          <canvas ref={frameRef} aria-hidden="true" className={contain ? styles.mediaBackdrop : "hidden"} />
          {contain && cover && (
            <Image src={cover} alt="" fill unoptimized loading="eager" className={styles.mediaBackdrop} onError={() => setPosterFailed(true)} />
          )}
          <div className="absolute inset-0">
            <InstagramVideoPlayer
              src={src}
              poster={contain ? undefined : cover}
              variant="neutral"
              objectFit={fit}
              preload={contain || !cover ? "auto" : undefined}
              onLoadedMetadata={measure}
              onLoadedData={(video) => {
                const frame = frameRef.current;
                if (!frame || getMediaFit(video.videoWidth, video.videoHeight, containFromRatio) !== "contain") return;
                // Draw from the existing player so the backdrop never loads or plays a second video.
                frame.width = Math.min(320, video.videoWidth);
                frame.height = Math.max(1, Math.round(frame.width * video.videoHeight / video.videoWidth));
                frame.getContext("2d")?.drawImage(video, 0, 0, frame.width, frame.height);
              }}
            />
          </div>
        </>
      )}
      {children}
    </div>
  );
}
