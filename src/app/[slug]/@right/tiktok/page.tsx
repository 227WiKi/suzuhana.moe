import ArchiveFilterBar from "@/components/ArchiveFilterBar";
import RightSection from "@/components/RightSection";
import { getTikTokPosts } from "@/lib/api";
import { getArchiveDateBounds, normalizeArchiveFilters } from "@/lib/archive-filters";
import { notFound } from "next/navigation";

export default async function TikTokRightRail({ params, searchParams }: PageProps<"/[slug]/tiktok">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const posts = await getTikTokPosts(slug);
  if (posts.length === 0) return notFound();

  const filters = normalizeArchiveFilters(query, "tiktok");
  const { minDate, maxDate } = getArchiveDateBounds(posts, (post) => post.date);
  const availableDates = [...new Set(posts.map((post) => post.date.slice(0, 10)))];

  return (
    <RightSection
      afterAbout={(
        <ArchiveFilterBar
          layout="rail"
          sortMode="tiktok"
          filters={filters}
          minDate={minDate}
          maxDate={maxDate}
          availableDates={availableDates}
        />
      )}
    />
  );
}
