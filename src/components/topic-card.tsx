import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { Shapes } from "lucide-react";
import type { Topic } from "@/types/learning";
import { TopicStars } from "@/components/topic-stars";

type TopicCardProps = {
  topic: Topic;
  index: number;
};

export function TopicCard({ topic, index }: TopicCardProps) {
  return (
    <Link
      href={`/hoc/${topic.slug}`}
      aria-label={`Học ${topic.name}`}
      className="topic-card"
      style={{ "--topic-accent": topic.themeColor, "--i": index } as CSSProperties}
    >
      <span className="topic-card-picture" aria-hidden="true">
        <span className="topic-card-blob" />
        {topic.coverImage ? (
          <Image src={topic.coverImage} alt="" width={140} height={140} className="topic-card-image" loading={index < 4 ? "eager" : "lazy"} />
        ) : topic.slug === "mau-sac" ? (
          <span className="topic-card-image color-toys"><i /><i /><i /></span>
        ) : (
          <Shapes className="topic-card-image" />
        )}
      </span>
      <span className="topic-card-title">{topic.name}</span>
      <TopicStars slug={topic.slug} total={topic.items.length} />
    </Link>
  );
}
