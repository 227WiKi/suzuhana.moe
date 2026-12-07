import type { Metadata } from "next";
import ArchiveEmptyState from "@/components/ArchiveEmptyState";
import ArchiveFilterBar from "@/components/ArchiveFilterBar";
import RichText from "@/components/RichText";
import XiaohongshuGrid from "@/components/XiaohongshuGrid";
import XiaohongshuVerifiedBadge from "@/components/XiaohongshuVerifiedBadge";
import { getXiaohongshuArchive, getUserData } from "@/lib/api";
import { applyArchiveFilters, getArchiveDateBounds, normalizeArchiveFilters } from "@/lib/archive-filters";
import { getArchivePath } from "@/lib/site";
import { NotebookText, UserRound } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: PageProps<"/[slug]/xiaohongshu">): Promise<Metadata> {
  const { slug } = await params;
  const user = await getUserData(slug, "xiaohongshu");
  if (!user) return {};

  return {
    title: `${user.name} · 小红书存档 | Suzuhana Moe`,
    description: `${user.name}的小红书笔记存档。`,
    alternates: { canonical: getArchivePath(slug, "xiaohongshu") },
  };
}

export default async function XiaohongshuPage({ params, searchParams }: PageProps<"/[slug]/xiaohongshu">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const archive = await getXiaohongshuArchive(slug);
  if (!archive) notFound();

  const { user, posts, count } = archive;
  const filters = normalizeArchiveFilters(query);
  const filteredPosts = applyArchiveFilters(posts, filters, (post) => post.date, (post) => `${post.date}:${post.id}`);
  const { minDate, maxDate } = getArchiveDateBounds(posts, (post) => post.date);
  const availableDates = [...new Set(posts.map((post) => post.date))];
  const postId = Array.isArray(query.post) ? query.post[0] : query.post;
  const linkedPost = !filteredPosts.some((post) => post.id === postId)
    ? posts.find((post) => post.id === postId)
    : undefined;

  return (
    <div lang="zh-CN" className="w-full py-5 sm:py-8 lg:pt-4">
      <header className="mb-6 flex items-center gap-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:mb-8 sm:gap-5 sm:p-6">
        <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border sm:size-20">
          {user.avatar ? <Image src={user.avatar} alt="" fill unoptimized className="object-cover" /> : <UserRound size={26} aria-hidden="true" />}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="flex items-center gap-[0.3em] text-[1.3125rem] leading-7 font-bold sm:text-2xl">
            <span className="min-w-0 wrap-anywhere">{user.name}</span>
            <XiaohongshuVerifiedBadge verified={user.verified} />
          </h1>
          {user.bio && (
            <p className="whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere sm:text-base">
              <RichText text={user.bio} platform="xiaohongshu" />
            </p>
          )}
        </div>
      </header>

      <section aria-labelledby="xiaohongshu-notes">
        <div className="mb-3 flex items-center justify-between border-b border-border pr-1">
          <h2 id="xiaohongshu-notes" className="-mb-px inline-flex items-center gap-2 border-b-2 border-social-xiaohongshu px-2 py-3 text-sm font-bold sm:px-3 sm:text-base">
            <NotebookText size={18} aria-hidden="true" className="text-social-xiaohongshu" />笔记
          </h2>
          <span className="text-xs text-muted-foreground">{count.toLocaleString("zh-CN")} 篇笔记</span>
        </div>
        <ArchiveFilterBar
          compact
          className="xl:hidden"
          filters={filters}
          minDate={minDate}
          maxDate={maxDate}
          availableDates={availableDates}
        />
        <XiaohongshuGrid posts={filteredPosts} user={user} linkedPost={linkedPost} />
        {filteredPosts.length === 0 && (
          <ArchiveEmptyState message="所选日期范围内没有笔记。" href={`/${slug}/xiaohongshu`} label="查看全部笔记" />
        )}
      </section>
    </div>
  );
}
