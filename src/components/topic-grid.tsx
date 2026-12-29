"use client";

import { TopicCard } from "@/components/topic-card";
import type { Topic } from "@/types/learning";

type TopicGridProps = {
  topics: Topic[];
};

export function TopicGrid({ topics }: TopicGridProps) {
  const firstTopics = ["gia-dinh", "con-vat", "do-an", "trai-cay", "hanh-dong", "bo-phan-co-the"];
  const ordered = [
    ...firstTopics.flatMap((slug) => topics.filter((topic) => topic.slug === slug)),
    ...topics.filter((topic) => !firstTopics.includes(topic.slug)),
  ];

  return (
    <section className="topic-picker" aria-label="Chủ đề học">
      <div className="topic-grid">
        {ordered.map((topic, index) => <TopicCard key={topic.id} topic={topic} index={index} />)}
      </div>
    </section>
  );
}
