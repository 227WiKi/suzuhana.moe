import type { XiaohongshuPost } from "./api";

export function getXiaohongshuSearchHref(keyword: string) {
  return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}`;
}

const socialToken = /([#＃][\p{L}\p{M}\p{N}_]+(?:\[话题\][#＃])?|(?<![a-zA-Z0-9_.+-])[@＠][\p{L}\p{M}\p{N}_]+(?:[.·・-][\p{L}\p{M}\p{N}_]+)*)/u;

export function splitXiaohongshuText(text: string) {
  return text.split(socialToken).map((part, index) => index % 2 === 0
    ? { label: part }
    : { label: part.replace(/\[话题\][#＃]$/, ""), isLink: true });
}

export function getXiaohongshuCover(post: XiaohongshuPost) {
  const first = post.media[0];
  return {
    url: post.images[0] || (first?.type === "image" ? first.url : first?.poster),
    width: first?.width,
    height: first?.height,
  };
}
