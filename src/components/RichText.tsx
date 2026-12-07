"use client";

import React from "react";
import type { ArchivePlatform, TikTokMention } from "@/lib/api";
import { getXiaohongshuSearchHref, splitXiaohongshuText } from "@/lib/xiaohongshu";

interface RichTextProps {
  text: string;
  className?: string;
  preventPropagation?: boolean;
  platform?: ArchivePlatform;
  mentions?: TikTokMention[];
}

const linkClassName = "text-accent hover:underline";
// Wrap a topic as a unit, with internal wrapping only when it exceeds a full line.
const topicLinkClassName = `${linkClassName} inline-block max-w-full [line-break:anywhere]`;

function resolveTikTokMentions(text: string, mentions: TikTokMention[]) {
  const spans: TikTokMention[] = [];
  const unmatched: TikTokMention[] = [];
  const overlaps = (start: number, end: number) =>
    spans.some((span) => start < span.end && span.start < end);

  // Claim verified offsets before searching for displaced mentions.
  for (const mention of mentions) {
    const { start, end } = mention;
    if (!mention.text) continue;
    if (Number.isInteger(start) && Number.isInteger(end) &&
        0 <= start && start < end && end <= text.length &&
        text.slice(start, end) === mention.text && !overlaps(start, end)) {
      spans.push(mention);
    } else {
      unmatched.push(mention);
    }
  }

  for (const mention of unmatched) {
    let start = text.indexOf(mention.text);
    while (start !== -1 && overlaps(start, start + mention.text.length)) {
      start = text.indexOf(mention.text, start + 1);
    }
    if (start !== -1) {
      spans.push({ ...mention, start, end: start + mention.text.length });
    }
  }

  return spans.sort((a, b) => a.start - b.start);
}

export default function RichText({
  text,
  className,
  preventPropagation = false,
  platform = 'twitter',
  mentions,
}: RichTextProps) {
  if (!text) return null;
  if (platform === 'xiaohongshu') {
    return (
      <span className={className}>
        {splitXiaohongshuText(text).map(({ label, isLink }, i) => {
          if (!isLink) return label;
          return (
            <a
              key={i}
              href={getXiaohongshuSearchHref(label.slice(1))}
              target="_blank"
              rel="noopener noreferrer"
              className={/^[#＃]/.test(label) ? topicLinkClassName : linkClassName}
              onClick={(event) => preventPropagation && event.stopPropagation()}
            >
              {label}
            </a>
          );
        })}
      </span>
    );
  }
  if (platform === 'tiktok') {
    const link = (label: string, path: string, key: number) => (
      <a
        key={key}
        href={`https://www.tiktok.com/${path}`}
        target="_blank"
        rel="noopener noreferrer"
        className={path.startsWith("tag/") ? topicLinkClassName : linkClassName}
        onClick={(e) => preventPropagation && e.stopPropagation()}
      >
        {label}
      </a>
    );
    const tokens = mentions === undefined
      ? /((?<![^\s\p{Ps}\p{Pi}"'])@[a-zA-Z0-9_.]*[a-zA-Z0-9_](?=\.?(?:$|[\s\p{Pe}\p{Pf},!?;:"'、。！？]))|[#＃][\p{L}\p{M}\p{N}_]+)/u
      : /([#＃][\p{L}\p{M}\p{N}_]+)/u;
    const renderText = (segment: string) => segment.split(tokens).map((part, i) => {
      if (i % 2 === 0) return part;
      const path = part.startsWith("@") ? part : `tag/${encodeURIComponent(part.slice(1))}`;
      return link(part, path, i);
    });
    const content: React.ReactNode[] = [];
    let cursor = 0;

    for (const mention of resolveTikTokMentions(text, mentions ?? [])) {
      content.push(
        <React.Fragment key={mention.start}>
          {renderText(text.slice(cursor, mention.start))}
          {mention.handle?.trim()
            ? link(mention.text, `@${mention.handle}`, mention.start)
            : <span className="text-accent">{mention.text}</span>}
        </React.Fragment>,
      );
      cursor = mention.end;
    }

    return (
      <span className={className}>
        {content}
        {renderText(text.slice(cursor))}
      </span>
    );
  }

  const tokens = platform === 'instagram'
    ? /(@[a-zA-Z0-9_.]+|[#＃][\p{L}\p{M}\p{N}_]+)/u
    : /(@[a-zA-Z0-9_.]+|#[^\s!@#$%^&*(),.?":{}|<>]+)/;

  return (
    <span className={className}>
      {text.split(tokens).map((part, i) => {
        if (i % 2 === 0) return part;

        if (part.startsWith("@")) {
          let username = part;
          let suffix = "";

          if (part.endsWith('.')) {
             username = part.slice(0, -1);
             suffix = ".";
          }

          const nameContent = username.slice(1);

          const href = platform === 'instagram'
            ? `https://www.instagram.com/${nameContent}/`
            : `https://x.com/${nameContent}`;

          return (
            <React.Fragment key={i}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
                onClick={(e) => preventPropagation && e.stopPropagation()}
              >
                {username}
              </a>
              {suffix}
            </React.Fragment>
          );
        }

        const hashtag = part.slice(1);
        const href = platform === 'instagram'
          ? `https://www.instagram.com/explore/tags/${encodeURIComponent(hashtag)}/`
          : `https://x.com/hashtag/${hashtag}`;

        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={topicLinkClassName}
            onClick={(e) => preventPropagation && e.stopPropagation()}
          >
            {part}
          </a>
        );
      })}
    </span>
  );
}
