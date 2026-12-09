"use client";

import type { CSSProperties } from "react";
import { Star } from "lucide-react";
import { useTopicStars } from "@/hooks/use-stars";

type TopicStarsProps = {
  slug: string;
  total: number;
};

export function TopicStars({ slug, total }: TopicStarsProps) {
  const { count } = useTopicStars(slug);
  const done = count >= total;

  return (
    <span className="topic-stars" data-done={done} aria-label={`${count} trên ${total} từ đã học`}>
      <span className="topic-stars-track" style={{ "--fill": `${Math.min(100, (count / total) * 100)}%` } as CSSProperties}>
        <span className="topic-stars-fill" />
      </span>
      <span className="topic-stars-count">
        <Star aria-hidden="true" />
        {count}/{total}
      </span>
    </span>
  );
}
