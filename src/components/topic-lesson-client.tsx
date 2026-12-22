"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Balloon, BookOpen, ChevronDown, Fish, Rabbit, Search, SlidersHorizontal } from "lucide-react";
import type { Topic } from "@/types/learning";
import { BackHomeButton } from "@/components/back-home-button";
import { BalloonGame } from "@/components/balloon-game";
import { Celebration } from "@/components/celebration";
import { FishGame } from "@/components/fish-game";
import { PeekGame } from "@/components/peek-game";
import { EmptyState } from "@/components/empty-state";
import { LearningCard } from "@/components/learning-card";
import { LearningControls } from "@/components/learning-controls";
import { ModeSelector } from "@/components/mode-selector";
import { QuizGame } from "@/components/quiz-game";
import { GAME_GOAL } from "@/lib/game-round";
import { SkyBackdrop } from "@/components/sky-backdrop";
import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { useLearningSession } from "@/hooks/use-learning-session";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useAutoSpeakPreference, useSoundPreference } from "@/hooks/use-sound-preference";
import { useTopicStars } from "@/hooks/use-stars";
import { useStoredString } from "@/lib/local-store";
import { hasUserActivation, sfx } from "@/lib/sfx";

type TopicLessonClientProps = {
  topic: Topic;
};

/** The games, in tab order. `id` is also what gets saved as the last-used tab. */
const GAMES = [
  { id: "play", label: "Tìm hình", icon: Search, color: "pink", Game: QuizGame, done: `Bé tìm đúng ${GAME_GOAL} hình liền!` },
  { id: "balloon", label: "Bóng bay", icon: Balloon, color: "blue", Game: BalloonGame, done: `Bé bắt được ${GAME_GOAL} quả bóng!` },
  { id: "fish", label: "Câu cá", icon: Fish, color: "teal", Game: FishGame, done: `Bé câu được ${GAME_GOAL} con cá!` },
  { id: "peek", label: "Ló đầu", icon: Rabbit, color: "grape", Game: PeekGame, done: `Bé bắt được ${GAME_GOAL} bạn ló đầu!` },
] as const;

type GameId = (typeof GAMES)[number]["id"];
type Tab = "learn" | GameId;
type CelebrationKind = "topic" | GameId | null;

const SWIPE_THRESHOLD = 40;
const TAB_STORAGE_KEY = "lesson-tab";
const TABS: Tab[] = ["learn", ...GAMES.map((game) => game.id)];

export function TopicLessonClient({ topic }: TopicLessonClientProps) {
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { autoSpeak, setAutoSpeak } = useAutoSpeakPreference();
  const { currentItem, progressLabel, mode, next, previous, setMode, restart } = useLearningSession(topic.items);
  const { play, playEnglish, stop, isPlaying, playingLanguage, isSupported } = usePronunciation();
  const stars = useTopicStars(topic.slug);

  // Remembered across topics and visits: the child lands in the game they picked last.
  const [storedTab, setStoredTab] = useStoredString(TAB_STORAGE_KEY, "learn");
  const tab: Tab = TABS.includes(storedTab as Tab) ? (storedTab as Tab) : "learn";
  const setTab = setStoredTab;
  const [isPressed, setIsPressed] = useState(false);
  const [notice, setNotice] = useState("");
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const [burstKey, setBurstKey] = useState(0);
  const [starKey, setStarKey] = useState(0);
  const [sessionId, setSessionId] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [celebration, setCelebration] = useState<CelebrationKind>(null);
  const celebratedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  const playCurrent = useCallback(async () => {
    if (!soundEnabled) {
      return;
    }

    if (!isSupported) {
      setNotice("Thiết bị chưa hỗ trợ phát âm tự động.");
      return;
    }

    setNotice("");
    await play(currentItem);
  }, [currentItem, isSupported, play, soundEnabled]);

  const handleSpeak = useCallback(async () => {
    setIsPressed(true);
    setBurstKey((key) => key + 1);

    if (soundEnabled) {
      sfx.pop();
    }

    window.setTimeout(() => setIsPressed(false), 220);
    await playCurrent();
  }, [playCurrent, soundEnabled]);

  const handleNext = useCallback(() => {
    stop();
    setDirection("next");
    next();
  }, [next, stop]);

  const handlePrevious = useCallback(() => {
    stop();
    setDirection("previous");
    previous();
  }, [previous, stop]);

  const handleSpeakEnglish = useCallback(async () => {
    if (!soundEnabled) {
      return;
    }

    if (!isSupported) {
      setNotice("Thiết bị chưa hỗ trợ phát âm tiếng Anh.");
      return;
    }

    const didSpeak = await playEnglish(currentItem);
    setNotice(didSpeak ? "" : "Thiết bị chưa có giọng đọc tiếng Anh.");
  }, [currentItem, isSupported, playEnglish, soundEnabled]);

  // Every time a card arrives: count it, maybe earn a star, and say the word.
  useEffect(() => {
    if (tab !== "learn" || celebration) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSeen((list) => (list.includes(currentItem.id) ? list : [...list, currentItem.id]));
      const freshStar = stars.earn(currentItem.id);

      if (freshStar) {
        setStarKey((key) => key + 1);
      }

      if (autoSpeak && soundEnabled && isSupported && hasUserActivation()) {
        void play(currentItem);
      }
    }, 280);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per card arrival
  }, [currentItem.id, tab, sessionId]);

  // Seen every word in this topic: time to party.
  useEffect(() => {
    if (celebratedRef.current || seen.length < topic.items.length) {
      return;
    }

    celebratedRef.current = true;
    const timer = window.setTimeout(() => {
      stop();
      setCelebration("topic");

      if (soundEnabled) {
        sfx.fanfare();
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [seen.length, soundEnabled, stop, topic.items.length]);

  useEffect(() => {
    if (tab !== "learn" || celebration) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [celebration, handleNext, handlePrevious, tab]);

  const switchTab = (nextTab: Tab) => {
    if (nextTab === tab) {
      return;
    }

    stop();

    if (soundEnabled) {
      sfx.pop();
    }

    setTab(nextTab);
  };

  const earnFromGame = (item: Topic["items"][number]) => {
    if (stars.earn(item.id)) {
      setStarKey((key) => key + 1);
    }
  };

  const celebrateGame = (kind: GameId) => {
    setCelebration(kind);

    if (soundEnabled) {
      sfx.fanfare();
    }
  };

  const openGame = (game: GameId) => {
    setCelebration(null);
    setTab(game);
  };

  const restartLearning = () => {
    stop();
    restart();
    setDirection("next");
    setSeen([]);
    celebratedRef.current = false;
    setSessionId((id) => id + 1);
    setCelebration(null);
    setTab("learn");
  };

  if (!topic.items.length) {
    return <EmptyState title="Chưa có dữ liệu" description="Chủ đề này sẽ sớm được cập nhật." />;
  }

  return (
    <main
      className="screen lesson"
      style={{ "--accent": topic.themeColor } as CSSProperties}
      onTouchStart={(event) => {
        touchStartXRef.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const startX = touchStartXRef.current;
        touchStartXRef.current = null;

        if (startX === null || tab !== "learn" || celebration) {
          return;
        }

        const deltaX = (event.changedTouches[0]?.clientX ?? startX) - startX;

        if (deltaX < -SWIPE_THRESHOLD) {
          handleNext();
        }

        if (deltaX > SWIPE_THRESHOLD) {
          handlePrevious();
        }
      }}
    >
      <SkyBackdrop />

      <header className="topbar">
        <BackHomeButton />
        <h1 className="lesson-title">
          {topic.coverImage ? <Image src={topic.coverImage} alt="" width={40} height={40} aria-hidden="true" /> : null}
          <span>{topic.name}</span>
        </h1>
        <div className="header-actions">
          <StarBadge value={stars.count} bumpKey={starKey} />
          <SoundToggle
            soundEnabled={soundEnabled}
            onToggle={() => {
              stop();
              toggleSound();
            }}
          />
        </div>
      </header>

      <div className="lesson-tabs" role="tablist" aria-label="Chọn cách chơi">
        <button type="button" role="tab" aria-selected={tab === "learn"} onClick={() => switchTab("learn")}>
          <BookOpen aria-hidden="true" /> Học từ
        </button>
        {GAMES.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => switchTab(id)}>
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <section className="lesson-body" aria-label={`Học ${topic.name.toLowerCase()}`}>
        {tab === "learn" ? (
          <>
            <LearningCard
              item={currentItem}
              isPressed={isPressed}
              isPlaying={isPlaying}
              isVietnamesePlaying={isPlaying && playingLanguage === "vi"}
              isEnglishPlaying={isPlaying && playingLanguage === "en"}
              onSpeak={() => void handleSpeak()}
              onSpeakEnglish={() => void handleSpeakEnglish()}
              direction={direction}
              burstKey={burstKey}
              starKey={starKey}
            />

            <LearningControls
              onPrevious={handlePrevious}
              onNext={handleNext}
              progressLabel={progressLabel}
              progress={seen.length / topic.items.length}
            />
          </>
        ) : (
          GAMES.filter((game) => game.id === tab).map(({ id, Game }) => (
            <Game
              key={id}
              items={topic.items}
              soundEnabled={soundEnabled}
              isPlaying={isPlaying}
              play={play}
              stop={stop}
              onCorrect={earnFromGame}
              paused={celebration !== null}
              onGoal={() => celebrateGame(id)}
            />
          ))
        )}

        {notice ? <p className="lesson-notice">{notice}</p> : null}

        <details className="parent-panel">
          <summary><SlidersHorizontal aria-hidden="true" /> Dành cho ba mẹ <ChevronDown aria-hidden="true" /></summary>
          <div className="parent-panel-body">
            <p className="parent-label">Thứ tự thẻ</p>
            <ModeSelector
              mode={mode}
              onChange={(nextMode) => {
                stop();
                setMode(nextMode);
              }}
            />
            <label className="parent-switch">
              <input type="checkbox" checked={autoSpeak} onChange={(event) => setAutoSpeak(event.target.checked)} />
              <span>Tự đọc từ khi sang thẻ mới</span>
            </label>
            <button
              type="button"
              className="parent-reset"
              onClick={() => {
                stars.reset();
                restartLearning();
              }}
            >
              Xoá sao của chủ đề này ({stars.count})
            </button>
          </div>
        </details>
      </section>

      {celebration ? (
        <Celebration
          seed={sessionId * 7 + TABS.indexOf(celebration === "topic" ? "learn" : celebration) * 101 + 3}
          title={celebration === "topic" ? "Giỏi quá!" : "Siêu quá!"}
          message={
            celebration === "topic"
              ? `Bé đã xem hết ${topic.items.length} từ ${topic.name.toLowerCase()}!`
              : GAMES.find((game) => game.id === celebration)?.done ?? ""
          }
          replayLabel={celebration === "topic" ? "Học lại" : "Chơi tiếp"}
          onReplay={celebration === "topic" ? restartLearning : () => setCelebration(null)}
          games={GAMES.filter((game) => game.id !== celebration).map((game) => ({
            key: game.id,
            label: game.label,
            icon: game.icon,
            color: game.color,
            onPlay: () => openGame(game.id),
          }))}
        />
      ) : null}
    </main>
  );
}
