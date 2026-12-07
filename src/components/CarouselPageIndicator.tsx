export default function CarouselPageIndicator({ items, activeIndex, aboveControls = false }: {
  items: readonly { url: string }[];
  activeIndex: number;
  aboveControls?: boolean;
}) {
  return (
    <div
      role="status"
      aria-label={`第 ${activeIndex + 1} 张，共 ${items.length} 张`}
      className={`pointer-events-none absolute left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-media-background/60 px-3 py-2 ${aboveControls ? "bottom-20" : "bottom-4"}`}
    >
      {items.map((item, index) => (
        <span
          key={`${item.url}-${index}`}
          aria-hidden="true"
          className={`h-2 rounded-full motion-safe:transition-[width,background-color] ${index === activeIndex ? "w-4 bg-media-foreground" : "w-2 bg-media-foreground/50"}`}
        />
      ))}
    </div>
  );
}
