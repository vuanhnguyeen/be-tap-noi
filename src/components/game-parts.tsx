import { Star, Volume2 } from "lucide-react";
import type { LearningItem } from "@/types/learning";
import { Mascot } from "@/components/mascot";
import { GAME_GOAL } from "@/lib/game-round";

type GamePromptProps = {
  target: LearningItem;
  solved: boolean;
  isPlaying: boolean;
  /** Line above the word while the child is still looking. */
  askLabel: string;
  /** Line above the word once it was found. */
  solvedLabel: string;
  /** Screen-reader text for the replay button, e.g. "bé tìm". */
  ariaVerb: string;
  onReplay: () => void;
};

/** Bông's speech bubble with the word to find and a big replay button. */
export function GamePrompt({ target, solved, isPlaying, askLabel, solvedLabel, ariaVerb, onReplay }: GamePromptProps) {
  return (
    <div className="quiz-prompt">
      <Mascot mood={solved ? "happy" : isPlaying ? "talking" : "idle"} className="quiz-mascot" />
      <button
        type="button"
        className="quiz-ask"
        onClick={onReplay}
        aria-label={`Nghe lại: ${ariaVerb} ${target.name}`}
        data-playing={isPlaying}
      >
        <span className="quiz-ask-label">{solved ? solvedLabel : askLabel}</span>
        <span className="quiz-ask-word">{target.name}</span>
        <span className="quiz-ask-speaker"><Volume2 aria-hidden="true" /></span>
      </button>
    </div>
  );
}

type GameScoreProps = {
  score: number;
  /** e.g. "Đã bắt được" — completed with "3 trên 5 …". */
  label: string;
  unit: string;
};

/** Row of stars that fill up towards the celebration. */
export function GameScore({ score, label, unit }: GameScoreProps) {
  return (
    <div className="quiz-score" aria-label={`${label} ${score} trên ${GAME_GOAL} ${unit}`}>
      {Array.from({ length: GAME_GOAL }, (_, index) => (
        <Star key={index} aria-hidden="true" data-on={index < score} />
      ))}
    </div>
  );
}
