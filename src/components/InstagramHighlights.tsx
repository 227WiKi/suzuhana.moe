"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import InstagramHighlightViewer, { InstagramHighlightCover } from "@/components/InstagramHighlightViewer";
import type { InstagramHighlight } from "@/lib/api";
import { useArchiveDialog } from "./useArchiveDialog";

interface InstagramHighlightsProps {
  highlights: InstagramHighlight[];
  initialHighlightId?: string;
}

interface HighlightPosition {
  highlightIndex: number;
  itemIndex: number;
}

function syncHighlightParam(highlightId?: string) {
  const url = new URL(window.location.href);
  if (highlightId) {
    url.searchParams.set("highlight", highlightId);
    url.searchParams.delete("post");
  } else if (url.searchParams.has("highlight")) {
    url.searchParams.delete("highlight");
    url.searchParams.delete("post");
  }
  if (url.href !== window.location.href) {
    window.history.replaceState(window.history.state, "", url);
  }
}

const scrollButtonClass = "icon-control absolute top-5 hidden cursor-pointer items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:inline-flex";

export default function InstagramHighlights({ highlights, initialHighlightId }: InstagramHighlightsProps) {
  const [selection, setPosition] = useState<HighlightPosition | null>(() => {
    const highlightIndex = highlights.findIndex((highlight) => highlight.id === initialHighlightId);
    return highlightIndex < 0 ? null : { highlightIndex, itemIndex: 0 };
  });
  const [scrollEdges, setScrollEdges] = useState({ left: false, right: false });
  const trackRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerId = useRef(initialHighlightId);
  const triggerButtons = useRef(new Map<string, HTMLButtonElement>());
  const { panelRef, phase, rendered: position, requestClose, swapped } = useArchiveDialog<HighlightPosition, HTMLDialogElement>(
    selection, (_, requested) => {
      if (requested) {
        setPosition(null);
        syncHighlightParam();
      }
      if (triggerId.current) triggerButtons.current.get(triggerId.current)?.focus();
    },
  );

  useEffect(() => {
    function restoreHighlight() {
      const id = new URL(window.location.href).searchParams.get("highlight");
      const highlightIndex = highlights.findIndex((highlight) => highlight.id === id);
      setPosition((current) => {
        if (highlightIndex < 0) return null;
        return current?.highlightIndex === highlightIndex ? current : { highlightIndex, itemIndex: 0 };
      });
    }
    window.addEventListener("popstate", restoreHighlight);
    return () => window.removeEventListener("popstate", restoreHighlight);
  }, [highlights]);

  useEffect(() => {
    const track = trackRef.current;
    const list = listRef.current;
    if (!track || !list) return;

    const observer = new ResizeObserver(() => updateScrollEdges(track));
    observer.observe(track);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  function updateScrollEdges(track: HTMLDivElement) {
    setScrollEdges({
      left: track.scrollLeft > 1,
      right: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
    });
  }

  function scrollStrip(direction: -1 | 1) {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.8 });
  }

  function openHighlight(highlightIndex: number) {
    const id = highlights[highlightIndex].id;
    triggerId.current = id;
    syncHighlightParam(id);
    setPosition({ highlightIndex, itemIndex: 0 });
  }

  const selected = position && highlights[position.highlightIndex];
  const canGoBack = !!position && (position.highlightIndex > 0 || position.itemIndex > 0);
  const canGoForward = !!selected && (
    position.highlightIndex < highlights.length - 1 || position.itemIndex < selected.items.length - 1
  );

  function step(direction: -1 | 1) {
    if (phase === "closing" || !position || !selected || !(direction === -1 ? canGoBack : canGoForward)) return;
    const itemIndex = position.itemIndex + direction;
    if (itemIndex >= 0 && itemIndex < selected.items.length) {
      setPosition({ ...position, itemIndex });
      return;
    }

    const highlightIndex = position.highlightIndex + direction;
    const next = highlights[highlightIndex];
    syncHighlightParam(next.id);
    setPosition({ highlightIndex, itemIndex: direction === -1 ? next.items.length - 1 : 0 });
  }

  return (
    <section lang="zh-CN" aria-label="精选快拍" className="relative mb-6 min-w-0 bg-background text-foreground">
      <div
        ref={trackRef}
        onScroll={(event) => updateScrollEdges(event.currentTarget)}
        className="overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        <ul ref={listRef} className="flex w-max gap-4 px-2 py-1 md:gap-7 md:px-12">
          {highlights.map((highlight, index) => (
            <li key={highlight.id}>
              <button
                ref={(button) => {
                  if (button) triggerButtons.current.set(highlight.id, button);
                  else triggerButtons.current.delete(highlight.id);
                }}
                type="button"
                aria-haspopup="dialog"
                onClick={() => openHighlight(index)}
                className="flex w-16 cursor-pointer flex-col items-center gap-1.5 rounded-lg text-center text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:w-[76px]"
              >
                <span className="size-16 rounded-full border border-border p-[3px] md:size-[76px]">
                  <InstagramHighlightCover highlight={highlight} />
                </span>
                <span className="max-w-full truncate pb-1">{highlight.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {scrollEdges.left && (
        <button type="button" aria-label="向左滚动精选快拍" onClick={() => scrollStrip(-1)} className={`${scrollButtonClass} left-1`}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      )}
      {scrollEdges.right && (
        <button type="button" aria-label="向右滚动精选快拍" onClick={() => scrollStrip(1)} className={`${scrollButtonClass} right-1`}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}

      {selected && (
        <InstagramHighlightViewer
          dialogRef={panelRef}
          phase={phase}
          swapped={swapped}
          highlight={selected}
          itemIndex={position.itemIndex}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          onStep={step}
          onSelectItem={(itemIndex) => { if (phase !== "closing" && itemIndex !== position.itemIndex) setPosition({ ...position, itemIndex }); }}
          onClose={requestClose}
        />
      )}
    </section>
  );
}
