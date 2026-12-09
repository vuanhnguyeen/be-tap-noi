import type { CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";

type LearningControlsProps = {
  onPrevious: () => void;
  onNext: () => void;
  progressLabel: string;
  /** 0–1: how much of the topic has been seen in this session. */
  progress?: number;
};

export function LearningControls({ onPrevious, onNext, progressLabel, progress = 0 }: LearningControlsProps) {
  return (
    <div className="lesson-nav">
      <button type="button" onClick={onPrevious} aria-label="Từ trước" className="nav-button nav-button--previous">
        <ArrowLeft aria-hidden="true" />
      </button>
      <div className="trail" aria-label={`Tiến trình ${progressLabel}`} style={{ "--progress": `${Math.round(progress * 100)}%` } as CSSProperties}>
        <span className="trail-track" aria-hidden="true">
          <span className="trail-fill" />
          <span className="trail-walker" />
          <Star className="trail-goal" />
        </span>
        <span className="trail-label">{progressLabel}</span>
      </div>
      <button type="button" onClick={onNext} aria-label="Từ tiếp theo" className="nav-button nav-button--next">
        <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}
