import type { Metadata } from "next";
import ArchiveEmptyState from "@/components/ArchiveEmptyState";
import ArchiveNotice from "@/components/ArchiveNotice";
import { getInstagramHighlights, getInstagramPosts, getUserData } from "@/lib/api";
import Link from "next/link";
import { notFound } from "next/navigation";
import InstagramGrid from "@/components/InstagramGrid";
import InstagramProfile from "@/components/InstagramProfile";
import InstagramHighlights from "@/components/InstagramHighlights";
import ArchiveFilterBar from "@/components/ArchiveFilterBar";
import FilteredArchiveResults from "@/components/FilteredArchiveResults";
import { Clapperboard, Grid } from "lucide-react";
import { getMemberBySlug } from "@/lib/members";
import { getArchivePath } from "@/lib/site";
import {
  appendArchiveFilters,
  applyArchiveFilters,
  getArchiveDateBounds,
  getArchiveFilterKey,
  normalizeArchiveFilters,
} from "@/lib/archive-filters";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; post?: string; highlight?: string; from?: string; to?: string; order?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return getMemberBySlug(slug) ? { alternates: { canonical: getArchivePath(slug, "instagram") } } : {};
}

const archiveViews = [
  { id: "posts", title: "帖子", icon: Grid },
  { id: "reels", title: "Reels", icon: Clapperboard },
] as const;

export default async function InstagramPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const filters = normalizeArchiveFilters(query);

  const [userData, posts, highlights] = await Promise.all([
    getUserData(slug, 'instagram'),
    getInstagramPosts(slug),
    getInstagramHighlights(slug),
  ]);

  if (!userData) return notFound();

  const notice = getMemberBySlug(slug)?.archiveNotices?.instagram;
  const hasReels = posts.some((post) => post.is_reel === true);
  const initialHighlightId = highlights.find((highlight) => highlight.id === query.highlight)?.id;
  const initialPostId = initialHighlightId ? undefined : query.post;
  const linkedPost = posts.find((post) => post.id === initialPostId);
  const showReels = hasReels && (
    query.tab === "reels" || (linkedPost?.is_reel === true && linkedPost.in_grid === false)
  );
  const activeView = showReels ? "reels" : "posts";
  const archivePath = `/${slug}/instagram`;
  const viewHref = (view: typeof activeView) => {
    const params = appendArchiveFilters(new URLSearchParams(), filters);
    if (view === "reels") params.set("tab", view);
    const queryString = params.toString();
    return queryString ? `${archivePath}?${queryString}` : archivePath;
  };

  const filteredPosts = applyArchiveFilters(
    posts.filter((post) => showReels ? post.is_reel === true : post.in_grid !== false),
    filters,
    (post) => post.date,
    (post) => `${post.date}:${post.id}`,
  );
  const { minDate, maxDate } = getArchiveDateBounds(posts, (post) => post.date);

  return (
    <div className="w-full py-4">
      <InstagramProfile userData={userData} />

      {/* The profile leaves 32px below itself; half of that keeps the note attached to it. */}
      {notice ? <ArchiveNotice className="-mt-4 mb-6">{notice}</ArchiveNotice> : null}

      {highlights.length > 0 && (
        <InstagramHighlights
          key={`${slug}:${initialHighlightId ?? ""}`}
          highlights={highlights}
          initialHighlightId={initialHighlightId}
        />
      )}

      <ArchiveFilterBar
        className="xl:hidden"
        filters={filters}
        minDate={minDate}
        maxDate={maxDate}
      />

      {hasReels ? (
        <nav aria-label="Instagram 存档" className="mb-4 flex gap-2 border-b border-border">
          {archiveViews.map(({ id, title, icon: Icon }) => (
            <Link
              key={id}
              href={viewHref(id)}
              scroll={false}
              aria-current={id === activeView ? "page" : undefined}
              className="relative inline-flex min-h-11 items-center gap-2 rounded-t-lg px-3 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:border-b-2 aria-[current=page]:after:border-accent"
            >
              <Icon size={18} aria-hidden="true" />
              {title}
            </Link>
          ))}
        </nav>
      ) : (
        <h2 className="mb-4 flex items-center gap-2 border-b border-border px-2 py-4 text-sm font-bold text-muted-foreground">
          <Grid size={18} aria-hidden="true" className="text-foreground" />
          帖子
        </h2>
      )}

      <FilteredArchiveResults filterKey={getArchiveFilterKey(filters)}>
        {filteredPosts.length > 0 ? (
          <InstagramGrid
            key={`${activeView}:${initialPostId ?? ""}`}
            posts={filteredPosts}
            userData={userData}
            reels={showReels}
            initialPostId={filteredPosts.some((post) => post.id === initialPostId) ? initialPostId : undefined}
          />
        ) : (
          <ArchiveEmptyState
            message={showReels ? "没有符合该日期范围的 Reels。" : "没有符合该日期范围的 Instagram 帖子。"}
            href={showReels ? `${archivePath}?tab=reels` : archivePath}
            label={showReels ? "查看全部 Reels" : "查看全部帖子"}
          />
        )}
      </FilteredArchiveResults>
    </div>
  );
}
