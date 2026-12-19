"use client";

import { useState } from "react";
import type { ArchiveUser, Tweet, TweetReference } from "@/lib/api";
import { formatArchiveDate } from "@/lib/archive-date";
import ImageGallery from "./ImageGallery";
import RichText from "./RichText";
import { CalendarDays, MessageCircle, Repeat, Heart, User } from "lucide-react";

interface TweetCardProps {
  tweet: Tweet;
  user: ArchiveUser;
  hideMedia?: boolean;
}

function Avatar({ src, name, className }: { src?: string; name: string; className: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initial = Array.from(name.trim())[0]?.toUpperCase();
    return (
      <span
        aria-hidden="true"
        className={`${className} inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground border border-border select-none`}
      >
        {initial || <User size={14} aria-hidden="true" />}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      className={`${className} rounded-full object-cover`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function QuotedPost({ post, hideMedia }: { post: TweetReference; hideMedia: boolean }) {
  const media = post.media ?? [];
  const name = post.name || (post.screen_name ? `@${post.screen_name}` : "未知用户");
  const fallbackText = post.unavailable ? "原推暂不可用" : media.length > 0 ? "" : "查看原推文";
  const text = post.text || fallbackText;

  return (
    <div className="mt-3 border border-border rounded-xl p-3 bg-muted dark:bg-black/30 hover:bg-muted dark:hover:bg-black/50 transition overflow-hidden">
      <div className="flex items-center gap-2 mb-2">
        <Avatar src={post.avatar} name={post.name || post.screen_name || ""} className="w-5 h-5 shrink-0 text-[10px]" />
        <span className="font-bold text-sm truncate text-foreground">{name}</span>
        {post.name && post.screen_name && (
          <span className="text-muted-foreground text-sm truncate">@{post.screen_name}</span>
        )}
      </div>
      {text && (
        <div className="text-sm text-foreground dark:text-muted-foreground whitespace-pre-wrap leading-5">
          <RichText
            text={text}
            preventPropagation={true}
          />
        </div>
      )}
      {!hideMedia && media.length > 0 && (
        <div className={text ? "mt-2" : undefined}>
          <ImageGallery media={media} />
        </div>
      )}
    </div>
  );
}

export default function TweetCard({ tweet, user, hideMedia = false }: TweetCardProps) {
  const mediaItems = tweet.media || [];

  const isRetweet = tweet.is_rt && tweet.rt_info?.type !== 'quote';
  const isQuote = tweet.is_rt && tweet.rt_info?.type === 'quote';

  const displayUser = isRetweet && tweet.rt_info ? tweet.rt_info : user;
  const displayName = "nickname" in displayUser && displayUser.nickname
    ? displayUser.nickname
    : displayUser.name;

  return (
    <article
      id={`tweet-${tweet.id}`}

      className="
        w-full mb-4
        bg-card
        rounded-2xl
        p-4
        shadow-sm hover:shadow-md transition-shadow
        border border-border
        scroll-mt-24
      "
    >

      {isRetweet && (
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2 ml-12 font-bold">
          <Repeat size={16} aria-hidden="true" className="text-muted-foreground" />
          <span className="hover:underline text-muted-foreground">{user.name}转发了这条推文</span>
        </div>
      )}

      <div className="flex gap-4">
        <div className="shrink-0">
          <Avatar
            src={displayUser.avatar}
            name={displayName || displayUser.screen_name || ""}
            className="w-11 h-11 text-base border border-border hover:opacity-90 transition"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
            <span className="font-bold text-foreground truncate hover:underline text-base">
              {displayName}
            </span>
            {displayUser.screen_name && (
              <span className="text-muted-foreground text-sm truncate">@{displayUser.screen_name}</span>
            )}
            <time dateTime={tweet.date?.slice(0, 10)} className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
              <CalendarDays size={16} aria-hidden="true" />
              {formatArchiveDate(tweet.date || "")}
            </time>
          </div>

          <div className="text-base leading-relaxed whitespace-pre-wrap text-foreground mb-3">
            <RichText
              text={tweet.text}
              preventPropagation={true}
            />
          </div>

          {!hideMedia && mediaItems.length > 0 && <ImageGallery media={mediaItems} />}

          {isQuote && tweet.rt_info && <QuotedPost post={tweet.rt_info} hideMedia={hideMedia} />}

          {isRetweet && tweet.quoted_info && <QuotedPost post={tweet.quoted_info} hideMedia={hideMedia} />}

          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[
              { label: "回复", value: tweet.stats.replies, icon: MessageCircle },
              { label: "转发", value: tweet.stats.retweets, icon: Repeat },
              { label: "喜欢", value: tweet.stats.likes, icon: Heart },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="inline-flex items-center gap-2">
                <dt className="inline-flex items-center gap-1"><Icon size={16} aria-hidden="true" /><span className="sr-only">{label}</span></dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  );
}
