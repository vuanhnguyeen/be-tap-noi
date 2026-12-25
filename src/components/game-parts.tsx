import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Volume2 } from "lucide-react";
import type { LearningItem } from "@/types/learning";
import { LearningImage } from "@/components/learning-image";
import { Mascot } from "@/components/mascot";
import { GAME_GOAL, TRAIN_PARADE } from "@/lib/game-round";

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
  /** Pictures answered right so far; each rides in a wagon. */
  cargo?: LearningItem[];
  /** Number of trains that already left; a new one rolls in after each. */
  trip?: number;
};

const WAGON_COLORS = ["#FF8A5B", "#FFC93C", "#6FD66B", "#5AB2FF", "#B98BFF"];

/** Engine + GAME_GOAL wagons; `cargo[0]` rides right behind the engine. */
function TrainCars({ cargo, className }: { cargo: LearningItem[]; className: string }) {
  return (
    <div className={className}>
      {Array.from({ length: GAME_GOAL }, (_, index) => GAME_GOAL - 1 - index).map((slot) => {
        const item = cargo[slot];

        return (
          <span
            key={slot}
            className="wagon"
            data-loaded={Boolean(item)}
            style={{ "--wagon": WAGON_COLORS[slot % WAGON_COLORS.length] } as CSSProperties}
          >
            {item ? (
              <span className="wagon-cargo" key={item.id}>
                <LearningImage item={item} size="tile" />
              </span>
            ) : null}
            <span className="wagon-box" />
            <span className="wagon-wheels"><i /><i /></span>
          </span>
        );
      })}
      <span className="engine">
        <span className="engine-smoke"><i /><i /><i /></span>
        <svg viewBox="0 0 100 80" aria-hidden="true">
          <rect x="58" y="6" width="12" height="20" rx="3" fill="#3b2c4a" />
          <rect x="52" y="2" width="24" height="8" rx="4" fill="#3b2c4a" />
          <rect x="6" y="10" width="40" height="44" rx="8" fill="#FF6B6B" />
          <rect x="12" y="16" width="28" height="20" rx="5" fill="#CFEFFF" />
          <rect x="4" y="6" width="46" height="9" rx="4" fill="#D94848" />
          <rect x="40" y="26" width="52" height="28" rx="10" fill="#FF6B6B" />
          <circle cx="92" cy="40" r="7" fill="#FFD43B" stroke="#E0A800" strokeWidth="2" />
          <rect x="4" y="50" width="90" height="10" rx="5" fill="#D94848" />
          <path d="M88 60 L100 74 L80 74 Z" fill="#7A6A86" />
        </svg>
        <span className="engine-wheels"><i /><i /><i /></span>
      </span>
    </div>
  );
}

/**
 * The full train's victory lap: big, in the middle of the screen whatever the scroll
 * position, crossing from the left edge to the right. Only transforms are animated so
 * it stays smooth on tablets.
 */
function TrainParade({ cargo }: { cargo: LearningItem[] }) {
  return createPortal(
    <div
      className="parade"
      aria-hidden="true"
      style={{ "--parade-start": `${TRAIN_PARADE.start}ms`, "--parade-run": `${TRAIN_PARADE.run}ms` } as CSSProperties}
    >
      <span className="parade-rails" />
      <div className="parade-mover">
        <span className="parade-toot">Tu tu!</span>
        <TrainCars cargo={cargo} className="train-cars parade-cars" />
      </div>
    </div>,
    document.body,
  );
}

/**
 * The reward train: one wagon per right answer. When all GAME_GOAL wagons are loaded,
 * the engine toots and a big train crosses the screen (then the celebration shows).
 */
export function GameScore({ score, label, unit, cargo = [], trip = 0 }: GameScoreProps) {
  const full = score >= GAME_GOAL;

  return (
    <div
      className="train"
      data-full={full}
      data-arrive={trip > 0}
      key={trip}
      aria-label={`${label} ${score} trên ${GAME_GOAL} ${unit}`}
      role="img"
    >
      <TrainCars cargo={cargo} className="train-cars" />
      <span className="train-rails" aria-hidden="true" />
      {full ? <TrainParade cargo={cargo} /> : null}
    </div>
  );
}
