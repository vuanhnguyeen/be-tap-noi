import { TopicCard } from "@/components/topic-card";
import type { Topic } from "@/types/learning";

type TopicGridProps = {
  topics: Topic[];
};

export function TopicGrid({ topics }: TopicGridProps) {
  return (
    <div className="topic-grid">
      {topics.map((topic, index) => <TopicCard key={topic.id} topic={topic} index={index} />)}
    </div>
  );
}
