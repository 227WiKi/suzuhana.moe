"use client";

import { useState, type ReactNode } from "react";
import type { ArchiveUser, Tweet, TweetReference } from "@/lib/api";
import { formatArchiveDate } from "@/lib/archive-date";
import ImageGallery, { type ImageGalleryLayout } from "./ImageGallery";
import RichText from "./RichText";
import { CalendarDays, MessageCircle, Repeat, Heart, User } from "lucide-react";

interface TweetCardProps {
  tweet: Tweet;
  user: ArchiveUser;
  hideMedia?: boolean;
  /** The home feed keeps the fixed-ratio grid; archive pages scroll media sideways. */
  galleryLayout?: ImageGalleryLayout;
  /** Shown at the right end of the author row, e.g. the platform mark on the home feed. */
  headerEnd?: ReactNode;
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

function QuotedPost({ post, hideMedia, galleryLayout }: {
  post: TweetReference;
  hideMedia: boolean;
  galleryLayout: ImageGalleryLayout;
}) {
  const media = post.media ?? [];
  const name = post.name || (post.screen_name ? `@${post.screen_name}` : "未知用户");
  const fallbackText = post.unavailable ? "原推暂不可用" : media.length > 0 ? "" : "查看原推文";
  const text = post.text || fallbackText;

  return (
    // 21px corners minus the 1px border and 12px padding leave the 8px media
    // corners exactly concentric, with the same 12px on the left, right and bottom.
    <div className="mt-3 border border-border rounded-[21px] p-3 bg-muted dark:bg-black/30 hover:bg-muted dark:hover:bg-black/50 transition overflow-hidden">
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
        <ImageGallery media={media} layout={galleryLayout} compact />
      )}
    </div>
  );
}

/** "回复 @name" for a reply whose text does not already start the conversation with that name. */
function ReplyTarget({ tweet }: { tweet: Tweet }) {
  const screenName = tweet.reply_to_screen_name;
  if (!tweet.is_reply || !screenName) return null;
  if (tweet.text.toLowerCase().includes(`@${screenName.toLowerCase()}`)) return null;

  return (
    <p className="-mt-1 mb-2 text-sm text-muted-foreground">
      回复 <span className="text-accent">@{screenName}</span>
    </p>
  );
}

interface TweetPostProps {
  tweet: Tweet;
  user: ArchiveUser;
  hideMedia: boolean;
  galleryLayout: ImageGalleryLayout;
  /** Draws the thread line from this post's avatar down to the next reply. */
  continuesThread?: boolean;
  /** Replies inside a thread need no "回复 @name" line: the thread line says it. */
  inThread?: boolean;
  headerEnd?: ReactNode;
}

function TweetPost({ tweet, user, hideMedia, galleryLayout, continuesThread = false, inThread = false, headerEnd }: TweetPostProps) {
  const mediaItems = tweet.media || [];

  const isRetweet = tweet.is_rt && tweet.rt_info?.type !== 'quote';
  const isQuote = tweet.is_rt && tweet.rt_info?.type === 'quote';

  const displayUser = isRetweet && tweet.rt_info ? tweet.rt_info : user;
  const displayName = "nickname" in displayUser && displayUser.nickname
    ? displayUser.nickname
    : displayUser.name;

  return (
    <>
      {isRetweet && (
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2 ml-12 font-bold">
          <Repeat size={16} aria-hidden="true" className="text-muted-foreground" />
          <span className="hover:underline text-muted-foreground">{user.name}转发了这条推文</span>
        </div>
      )}

      <div className="flex gap-4">
        <div className="shrink-0 flex flex-col items-center">
          <Avatar
            src={displayUser.avatar}
            name={displayName || displayUser.screen_name || ""}
            className="w-11 h-11 text-base border border-border hover:opacity-90 transition"
          />
          {continuesThread && (
            <div aria-hidden="true" className="mt-1 w-0.5 flex-1 rounded-full bg-zinc-200 dark:bg-zinc-700" />
          )}
        </div>

        <div className={`flex-1 min-w-0 ${continuesThread ? "pb-5" : ""}`}>
          <div className="mb-2 flex items-start gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-base">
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
            {headerEnd}
          </div>

          {!inThread && <ReplyTarget tweet={tweet} />}

          <div className="text-base leading-relaxed whitespace-pre-wrap text-foreground mb-3">
            <RichText
              text={tweet.text}
              preventPropagation={true}
            />
          </div>

          {!hideMedia && mediaItems.length > 0 && <ImageGallery media={mediaItems} layout={galleryLayout} />}

          {isQuote && tweet.rt_info && <QuotedPost post={tweet.rt_info} hideMedia={hideMedia} galleryLayout={galleryLayout} />}

          {isRetweet && tweet.quoted_info && <QuotedPost post={tweet.quoted_info} hideMedia={hideMedia} galleryLayout={galleryLayout} />}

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
    </>
  );
}

export default function TweetCard({ tweet, user, hideMedia = false, galleryLayout = "carousel", headerEnd }: TweetCardProps) {
  const replies = tweet.threadReplies ?? [];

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
      <TweetPost
        tweet={tweet}
        user={user}
        hideMedia={hideMedia}
        galleryLayout={galleryLayout}
        continuesThread={replies.length > 0}
        headerEnd={headerEnd}
      />

      {/* The member's own replies continue the post on the same card, joined by the thread line. */}
      {replies.map((reply, index) => (
        <section
          key={reply.id}
          id={`tweet-${reply.id}`}
          aria-label="本人回复"
          className="-mx-2 px-2 rounded-xl scroll-mt-24"
        >
          <TweetPost
            tweet={reply}
            user={user}
            hideMedia={hideMedia}
            galleryLayout={galleryLayout}
            continuesThread={index < replies.length - 1}
            inThread
          />
        </section>
      ))}
    </article>
  );
}
