import ArchiveFilterBar from "@/components/ArchiveFilterBar";
import RightSection from "@/components/RightSection";
import { getXiaohongshuArchive } from "@/lib/api";
import { getArchiveDateBounds, normalizeArchiveFilters } from "@/lib/archive-filters";
import { notFound } from "next/navigation";

export default async function XiaohongshuRightRail({ params, searchParams }: PageProps<"/[slug]/xiaohongshu">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const archive = await getXiaohongshuArchive(slug);
  if (!archive) notFound();

  const filters = normalizeArchiveFilters(query);
  const { minDate, maxDate } = getArchiveDateBounds(archive.posts, (post) => post.date);
  const availableDates = [...new Set(archive.posts.map((post) => post.date))];

  return (
    <RightSection
      afterAbout={(
        <ArchiveFilterBar
          layout="rail"
          filters={filters}
          minDate={minDate}
          maxDate={maxDate}
          availableDates={availableDates}
        />
      )}
    />
  );
}
