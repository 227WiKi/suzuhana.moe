import type { Metadata } from "next";
import ArchiveEmptyState from "@/components/ArchiveEmptyState";
import ArchiveFilterBar from "@/components/ArchiveFilterBar";
import FilteredArchiveResults from "@/components/FilteredArchiveResults";
import TikTokGrid from "@/components/TikTokGrid";
import TikTokProfile from "@/components/TikTokProfile";
import { getTikTokPosts, getUserData } from "@/lib/api";
import {
  applyArchiveFilters,
  getArchiveDateBounds,
  getArchiveFilterKey,
  normalizeArchiveFilters,
} from "@/lib/archive-filters";
import { getArchivePath } from "@/lib/site";
import { Grid3X3 } from "lucide-react";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: PageProps<"/[slug]/tiktok">): Promise<Metadata> {
  const { slug } = await params;
  const [user, posts] = await Promise.all([getUserData(slug, "tiktok"), getTikTokPosts(slug)]);
  if (!user || !posts.length) return {};

  return {
    title: `${user.name} · TikTok 存档 | Suzuhana Moe`,
    alternates: { canonical: getArchivePath(slug, "tiktok") },
  };
}

export default async function TikTokPage({ params, searchParams }: PageProps<"/[slug]/tiktok">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [userData, posts] = await Promise.all([getUserData(slug, "tiktok"), getTikTokPosts(slug)]);
  if (!userData || posts.length === 0) return notFound();

  const filters = normalizeArchiveFilters(query, "tiktok");
  const showPinned = !filters.from && !filters.to && filters.order === "desc";
  const filteredPosts = applyArchiveFilters(posts, filters, (post) => post.date, (post) => `${post.date}:${post.id}`);
  // Stable sorts preserve newest-first order when the primary comparison ties.
  if (showPinned) {
    filteredPosts.sort((left, right) => Number(right.is_pinned === true) - Number(left.is_pinned === true));
  } else if (filters.order === "popular") {
    filteredPosts.sort((left, right) => (
      (right.stats?.views ?? 0) - (left.stats?.views ?? 0)
      || (right.stats?.likes ?? 0) - (left.stats?.likes ?? 0)
    ));
  }
  const { minDate, maxDate } = getArchiveDateBounds(posts, (post) => post.date);
  const availableDates = [...new Set(posts.map((post) => post.date.slice(0, 10)))];
  const postId = Array.isArray(query.post) ? query.post[0] : query.post;
  const linkedPost = !filteredPosts.some((post) => post.id === postId)
    ? posts.find((post) => post.id === postId)
    : undefined;

  return (
    <div lang="zh-CN" className="w-full py-6 sm:py-8 lg:pt-4">
      <TikTokProfile userData={userData} />

      <section aria-labelledby="tiktok-videos">
        <div className="mb-3 border-b border-border">
          <h2 id="tiktok-videos" className="-mb-px inline-flex items-center gap-2 border-b-2 border-current px-4 py-3 text-base font-bold sm:px-6">
            <Grid3X3 size={17} aria-hidden="true" />视频
          </h2>
        </div>

        <ArchiveFilterBar
          className="xl:hidden"
          sortMode="tiktok"
          filters={filters}
          minDate={minDate}
          maxDate={maxDate}
          availableDates={availableDates}
        />

        <FilteredArchiveResults filterKey={getArchiveFilterKey(filters)}>
          <TikTokGrid posts={filteredPosts} userData={userData} linkedPost={linkedPost} showPinned={showPinned} />
          {filteredPosts.length === 0 && (
            <ArchiveEmptyState message="所选日期范围内没有作品。" href={`/${slug}/tiktok`} label="查看全部作品" />
          )}
        </FilteredArchiveResults>
      </section>
    </div>
  );
}
