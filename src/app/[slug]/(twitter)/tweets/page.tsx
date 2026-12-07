import type { Metadata } from 'next';
import { getTweetCalendarData, getTweetPage, getUserData } from '@/lib/api';
import { notFound } from 'next/navigation';
import TweetList from '@/components/TweetList';
import ArchiveFilterBar from '@/components/ArchiveFilterBar';
import FilteredArchiveResults from '@/components/FilteredArchiveResults';
import { getArchiveFilterKey, normalizeArchiveFilters } from '@/lib/archive-filters';
import { getMemberBySlug } from '@/lib/members';
import { getArchivePath } from '@/lib/site';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ date?: string; post?: string; from?: string; to?: string; order?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return getMemberBySlug(slug) ? { alternates: { canonical: getArchivePath(slug, 'twitter') } } : {};
}

export default async function TweetsPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const date = query.date ?? "";
  const post = query.post ?? "";
  const filters = normalizeArchiveFilters(query);

  const [user, page, calendar] = await Promise.all([
    getUserData(slug, 'twitter'),
    getTweetPage(slug, 0, 20, date, filters, post),
    getTweetCalendarData(slug),
  ]);
  if (!user) return notFound();

  return (
    <>
      <ArchiveFilterBar
        className="xl:hidden"
        filters={filters}
        minDate={calendar?.start}
        maxDate={calendar?.end}
      />
      <FilteredArchiveResults filterKey={getArchiveFilterKey(filters)}>
        <TweetList
          key={`${post ? `post-${post}` : date || "latest"}:${getArchiveFilterKey(filters)}`}
          initialTweets={page.items}
          initialOffset={page.startOffset ?? 0}
          initialPreviousOffset={page.previousOffset ?? null}
          nextOffset={page.nextOffset}
          targetTweetId={page.targetId}
          slug={slug}
          user={user}
          filters={filters}
        />
      </FilteredArchiveResults>
    </>
  );
}
