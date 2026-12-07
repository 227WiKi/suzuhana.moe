import type { TikTokUser } from "@/lib/api";
import { BadgeCheck, UserRound } from "lucide-react";
import Image from "next/image";
import RichText from "@/components/RichText";

export default function TikTokProfile({ userData }: { userData: TikTokUser }) {
  return (
    <header className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 sm:mb-8 sm:gap-x-7">
      <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border sm:size-28">
        {userData.avatar ? (
          <Image src={userData.avatar} alt="" fill unoptimized className="object-cover" />
        ) : (
          <UserRound size={24} aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1 basis-48">
        <h1 className="text-xl font-bold leading-tight break-words sm:text-3xl">
          <span lang="ja">{userData.name}</span>
          {userData.verified && (
            <BadgeCheck role="img" aria-label="已认证" className="ml-1.5 inline size-5 align-[-0.1em] text-cyan-600 dark:text-cyan-400" />
          )}
        </h1>
        <p className="mt-1.5 break-all text-sm font-semibold text-muted-foreground sm:text-base">
          @{userData.screen_name}
        </p>
        {userData.bio && (
          <p lang="ja" className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
            <RichText text={userData.bio} platform="tiktok" />
          </p>
        )}
      </div>
    </header>
  );
}
