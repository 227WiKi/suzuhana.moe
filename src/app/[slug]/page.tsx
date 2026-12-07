import type { Metadata } from 'next';
import { getMemberProfile } from '@/lib/api';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ProfileImageCard, ProfileInfoCard, WikiBannerCard, WikiBoxCard } from '@/components/ProfileCards';
import { Instagram, BookOpen, ArrowUpRight } from 'lucide-react';
import TikTokIcon from '@/components/icons/TikTokIcon';
import XIcon from '@/components/icons/XIcon';
import XiaohongshuIcon from '@/components/icons/XiaohongshuIcon';

// The 1px border and 19px padding put the icon 20px from the outer edge.
const socialCardClassName =
  'flex min-w-0 flex-col gap-3 rounded-[32px] border border-border bg-card p-[19px] shadow-sm transition-colors';

export async function generateMetadata({ params }: PageProps<'/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  return await getMemberProfile(slug) ? { alternates: { canonical: `/${slug}` } } : {};
}

export default async function ProfilePage({ params }: PageProps<'/[slug]'>) {
  const { slug } = await params;
  const memberProfile = await getMemberProfile(slug);
  if (!memberProfile) return notFound();
  const { member, xiaohongshu, profile, socialUser } = memberProfile;
  const { twitter, instagram, tiktok, blog: blogUrl } = member.accounts;

  const isHorizontal = profile.assets.type === 'horizontal';
  const hasPhoto = Boolean(profile.assets.formula);
  const socialCardCount = [twitter, instagram, tiktok, xiaohongshu, blogUrl].filter(Boolean).length;
  const socialColumns = socialCardCount === 3
    ? '@min-[440px]:grid-cols-2 @min-[600px]:grid-cols-3'
    : socialCardCount >= 2 ? '@min-[440px]:grid-cols-2' : '';

  return (
    <div className="@container mx-auto mt-4 flex min-h-[calc(100vh-100px)] max-w-[1400px] flex-col gap-6 pb-10">
      <div className={`grid grid-cols-1 gap-6 ${!hasPhoto ? '' : isHorizontal ? '@min-[560px]:grid-cols-2' : '@min-[560px]:grid-cols-12'}`}>
        <div className={`min-w-0 ${isHorizontal || !hasPhoto ? '' : '@min-[560px]:col-span-7'}`}>
          <ProfileInfoCard profile={profile} socialUser={socialUser} />
        </div>
        {profile.assets.formula ? (
          <div className={`flex min-w-0 flex-col gap-6 ${isHorizontal ? '' : '@min-[560px]:col-span-5'}`}>
            <ProfileImageCard profile={profile} className={isHorizontal ? 'aspect-[3/2] shrink-0' : 'min-h-[500px] flex-1'} />
            {isHorizontal ? <WikiBoxCard slug={slug} name={profile.name} className="flex-1" /> : null}
          </div>
        ) : null}
      </div>
      {!isHorizontal || !hasPhoto ? (
        <WikiBannerCard slug={slug} name={profile.name} />
      ) : null}
      <div className={`grid grid-cols-1 gap-4 ${socialColumns}`}>
        {twitter ? (
          <Link href={`/${slug}/tweets`} className={`${socialCardClassName} hover:border-social-twitter`}>
            <span className="flex size-12 items-center justify-center rounded-[12px] bg-social-twitter/10 text-social-twitter"><XIcon size={24} /></span>
            <h2 className="mt-1 text-lg font-bold leading-6 wrap-anywhere">X</h2>
            <span className="mt-auto inline-flex items-center gap-2 text-sm text-social-twitter">查看推文<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        ) : null}
        {instagram ? (
          <Link href={`/${slug}/instagram`} className={`${socialCardClassName} hover:border-social-instagram`}>
            <span className="flex size-12 items-center justify-center rounded-[12px] bg-social-instagram/10 text-social-instagram"><Instagram size={24} aria-hidden="true" /></span>
            <h2 className="mt-1 text-lg font-bold leading-6 wrap-anywhere">Instagram</h2>
            <span className="mt-auto inline-flex items-center gap-2 text-sm text-social-instagram">查看帖子<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        ) : null}
        {tiktok ? (
          <Link href={`/${slug}/tiktok`} className={`${socialCardClassName} hover:border-social-tiktok-mono dark:hover:border-social-tiktok-mono/50`}>
            <span className="flex size-12 items-center justify-center rounded-[12px] bg-social-tiktok-mono/10 text-social-tiktok-mono"><TikTokIcon size={24} /></span>
            <h2 className="mt-1 text-lg font-bold leading-6 wrap-anywhere">TikTok</h2>
            <span className="mt-auto inline-flex items-center gap-2 text-sm text-social-tiktok-mono">查看作品<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        ) : null}
        {xiaohongshu ? (
          <Link href={`/${slug}/xiaohongshu`} lang="zh-CN" className={`${socialCardClassName} hover:border-social-xiaohongshu`}>
            <span className="flex size-12 items-center justify-center rounded-[12px] bg-social-xiaohongshu/10 text-social-xiaohongshu"><XiaohongshuIcon size={32} /></span>
            <h2 className="mt-1 text-lg font-bold leading-6 wrap-anywhere">小红书</h2>
            <span className="mt-auto inline-flex items-center gap-2 text-sm text-social-xiaohongshu">查看笔记<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        ) : null}
        {blogUrl ? (
          <Link href={blogUrl} className={`${socialCardClassName} hover:border-social-blog`}>
            <span className="flex size-12 items-center justify-center rounded-[12px] bg-social-blog/10 text-social-blog"><BookOpen size={24} aria-hidden="true" /></span>
            <h2 className="mt-1 text-lg font-bold leading-6 wrap-anywhere">博客</h2>
            <span className="mt-auto inline-flex items-center gap-2 text-sm text-social-blog">查看博客<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
