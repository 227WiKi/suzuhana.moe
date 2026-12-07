import { Heart, MessageCircle, Star } from "lucide-react";
import ArchiveMetric from "./ArchiveMetric";

const metrics = {
  likes: { label: "点赞", Icon: Heart },
  collects: { label: "收藏", Icon: Star },
  comments: { label: "评论", Icon: MessageCircle },
};

export default function XiaohongshuMetric({ kind, count }: {
  kind: keyof typeof metrics;
  count?: number;
}) {
  if (count == null) return null;

  const { label, Icon } = metrics[kind];
  const formattedCount = count >= 10_000 ? `${(Math.round(count / 1_000) / 10).toFixed(1)}万` : String(count);

  return <ArchiveMetric Icon={Icon} label={label} value={formattedCount} />;
}
