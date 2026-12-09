import { Star } from "lucide-react";
import type { LearningItem } from "@/types/learning";
import { Burst } from "@/components/burst";
import { LearningImage } from "@/components/learning-image";
import { PronunciationButton } from "@/components/pronunciation-button";

type LearningCardProps = {
  item: LearningItem;
  isPressed: boolean;
  isPlaying: boolean;
  isVietnamesePlaying: boolean;
  isEnglishPlaying: boolean;
  onSpeak: () => void;
  onSpeakEnglish: () => void;
  /** Which way the new card slides in. */
  direction?: "next" | "previous";
  /** Increments on every picture tap to fire a sparkle burst. */
  burstKey?: number;
  /** Increments when a new star is earned for this word. */
  starKey?: number;
};

export function LearningCard({
  item,
  isPressed,
  isPlaying,
  isVietnamesePlaying,
  isEnglishPlaying,
  onSpeak,
  onSpeakEnglish,
  direction = "next",
  burstKey = 0,
  starKey = 0,
}: LearningCardProps) {
  return (
    <div className="word-card" data-playing={isPlaying}>
      <button
        type="button"
        onClick={onSpeak}
        aria-label={`Phát âm ${item.speechText}`}
        className="word-picture-button"
      >
        <span className="word-stage" data-pressed={isPressed} data-tapped={burstKey > 0}>
          <span className="word-blob" aria-hidden="true" />
          <span className="word-ring" aria-hidden="true" />
          <span className="word-picture" key={item.id} data-direction={direction}>
            <span className="word-picture-wiggle" key={burstKey}>
              <LearningImage item={item} />
            </span>
          </span>
          <Burst burstKey={burstKey} />
          {starKey ? (
            <span className="star-earned" key={`star-${starKey}`} aria-hidden="true">
              <Star /> +1
            </span>
          ) : null}
          <span className="word-tap-hint" aria-hidden="true">👆</span>
        </span>
        <span className="word-name" key={`name-${item.id}`}>{item.name}</span>
      </button>
      <div className="word-listen">
        <PronunciationButton
          onClick={onSpeak}
          isPlaying={isVietnamesePlaying}
          ariaLabel={`Nghe tiếng Việt ${item.speechText}`}
          label="Tiếng Việt"
          variant="vietnamese"
        />
        <PronunciationButton
          onClick={onSpeakEnglish}
          isPlaying={isEnglishPlaying}
          ariaLabel={`Nghe tiếng Anh ${item.name}`}
          label="English"
          variant="english"
        />
      </div>
    </div>
  );
}
