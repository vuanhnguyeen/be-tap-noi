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
    <MascotBubble
      label={solved ? solvedLabel : askLabel}
      word={target.name}
      mood={solved ? "happy" : isPlaying ? "talking" : "idle"}
      isPlaying={isPlaying}
      onReplay={onReplay}
      replayLabel={`Nghe lại: ${ariaVerb} ${target.name}`}
    />
  );
}

type MascotBubbleProps = {
  label: string;
  word: string;
  mood: "idle" | "happy" | "talking";
  isPlaying?: boolean;
  /** Without it the bubble is plain text, with no speaker button. */
  onReplay?: () => void;
  replayLabel?: string;
};

/** Bông with a speech bubble: a small line, then a big word. */
export function MascotBubble({ label, word, mood, isPlaying = false, onReplay, replayLabel }: MascotBubbleProps) {
  const content = (
    <>
      <span className="quiz-ask-label">{label}</span>
      <span className="quiz-ask-word">{word}</span>
      {onReplay ? <span className="quiz-ask-speaker"><Volume2 aria-hidden="true" /></span> : null}
    </>
  );

  return (
    <div className="quiz-prompt">
      <Mascot mood={mood} className="quiz-mascot" />
      {onReplay ? (
        <button type="button" className="quiz-ask" onClick={onReplay} aria-label={replayLabel ?? word} data-playing={isPlaying}>
          {content}
        </button>
      ) : (
        <div className="quiz-ask quiz-ask--plain" aria-live="polite">{content}</div>
      )}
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
