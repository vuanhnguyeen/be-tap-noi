"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BookOpen, ChevronDown, Gamepad2, SlidersHorizontal } from "lucide-react";
import type { Topic } from "@/types/learning";
import { BackHomeButton } from "@/components/back-home-button";
import { Celebration } from "@/components/celebration";
import { GameBar, GameMenu } from "@/components/game-menu";
import { GAMES, type GameId, isGameId, suggestGames } from "@/components/game-registry";
import { EmptyState } from "@/components/empty-state";
import { LearningBreak } from "@/components/learning-break";
import { LearningCard } from "@/components/learning-card";
import { LearningControls } from "@/components/learning-controls";
import { ModeSelector } from "@/components/mode-selector";
import { MusicSwitch } from "@/components/music-switch";
import { SkyBackdrop } from "@/components/sky-backdrop";
import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { useLearningSession } from "@/hooks/use-learning-session";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useReducedMotionPreference } from "@/hooks/use-reduced-motion-preference";
import { useAutoSpeakPreference, useSoundPreference } from "@/hooks/use-sound-preference";
import { useTopicStars } from "@/hooks/use-stars";
import { readStored, useStoredString } from "@/lib/local-store";
import { hasUserActivation, sfx } from "@/lib/sfx";

type TopicLessonClientProps = {
  topic: Topic;
};

/** What the lesson screen shows: the word cards, the game menu, or one game. */
type View = "learn" | "games" | GameId;
type CelebrationKind = "topic" | GameId | null;

const SWIPE_THRESHOLD = 40;
const TAB_STORAGE_KEY = "lesson-tab";

export function TopicLessonClient({ topic }: TopicLessonClientProps) {
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { autoSpeak, setAutoSpeak } = useAutoSpeakPreference();
  const { reducedMotion, setReducedMotion } = useReducedMotionPreference();
  const [lastTopic, setLastTopic] = useStoredString("last-topic", topic.slug);
  const [savedSeen, setSavedSeen] = useStoredString(`topic-seen:${topic.slug}`, "[]");
  const [savedBreakAt, setSavedBreakAt] = useStoredString(`topic-break-at:${topic.slug}`, "0");
  const { currentItem, progressLabel, mode, next, previous, setMode, restart } = useLearningSession(topic.items, topic.slug);
  const { play, playEnglish, stop, isPlaying, playingLanguage, isSupported } = usePronunciation();
  const stars = useTopicStars(topic.slug);

  // Remembered across topics and visits: the child lands in the game they picked last.
  const [storedTab, setStoredTab] = useStoredString(TAB_STORAGE_KEY, "learn");
  const tab: View = storedTab === "games" || isGameId(storedTab) ? storedTab : "learn";
  const setTab = setStoredTab;
  const activeGame = GAMES.find((game) => game.id === tab) ?? null;
  const [isPressed, setIsPressed] = useState(false);
  const [notice, setNotice] = useState("");
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const [burstKey, setBurstKey] = useState(0);
  const [starKey, setStarKey] = useState(0);
  const [sessionId, setSessionId] = useState(0);
  const seen = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(savedSeen);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  }, [savedSeen]);
  const [celebration, setCelebration] = useState<CelebrationKind>(null);
  const [breakTime, setBreakTime] = useState(false);
  const lastBreakAt = Number.parseInt(savedBreakAt, 10) || 0;
  const celebratedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (lastTopic !== topic.slug) setLastTopic(topic.slug);
  }, [lastTopic, setLastTopic, topic.slug]);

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
    if (tab !== "learn" || celebration || breakTime) {
      return;
    }

    const timer = window.setTimeout(() => {
      const savedItems = (() => {
        try {
          const parsed: unknown = JSON.parse(readStored(`topic-seen:${topic.slug}`) ?? "[]");
          return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
        } catch {
          return [];
        }
      })();
      if (!savedItems.includes(currentItem.id)) setSavedSeen(JSON.stringify([...savedItems, currentItem.id]));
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
  }, [breakTime, currentItem.id, tab, sessionId]);

  // Seen every word in this topic: time to party.
  useEffect(() => {
    if (celebratedRef.current || seen.length < topic.items.length) {
      return;
    }

    celebratedRef.current = true;
    const timer = window.setTimeout(() => {
      stop();
      setCelebration("topic");
      setSavedSeen("[]");
      setSavedBreakAt("0");

      if (soundEnabled) {
        sfx.fanfare();
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [seen.length, setSavedBreakAt, setSavedSeen, soundEnabled, stop, topic.items.length]);

  useEffect(() => {
    if (tab !== "learn" || celebration || breakTime || seen.length >= topic.items.length || seen.length < lastBreakAt + 5) return;
    setSavedBreakAt(String(seen.length));
    setBreakTime(true);
    stop();
  }, [breakTime, celebration, lastBreakAt, seen.length, setSavedBreakAt, stop, tab, topic.items.length]);

  useEffect(() => {
    if (tab !== "learn" || celebration || breakTime) {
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
  }, [breakTime, celebration, handleNext, handlePrevious, tab]);

  const switchTab = (nextTab: View) => {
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
    setBreakTime(false);
    setCelebration(null);
    setTab(game);
  };

  const restartLearning = () => {
    stop();
    restart();
    setDirection("next");
    setSavedSeen("[]");
    setBreakTime(false);
    setSavedBreakAt("0");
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

        if (startX === null || tab !== "learn" || celebration || breakTime) {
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
        <button type="button" role="tab" aria-selected={tab !== "learn"} onClick={() => switchTab("games")}>
          <Gamepad2 aria-hidden="true" /> Trò chơi
        </button>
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
        ) : activeGame ? (
          <>
            <GameBar game={activeGame} onBack={() => switchTab("games")} />
            <activeGame.Game
              key={activeGame.id}
              items={topic.items}
              soundEnabled={soundEnabled}
              isPlaying={isPlaying}
              play={play}
              stop={stop}
              onCorrect={earnFromGame}
              paused={celebration !== null}
              onGoal={() => celebrateGame(activeGame.id)}
            />
          </>
        ) : (
          <GameMenu onPick={(game) => switchTab(game)} />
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
            <label className="parent-switch">
              <input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} />
              <span>Giảm chuyển động và hiệu ứng</span>
            </label>
            <MusicSwitch />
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

      {breakTime ? <LearningBreak onContinue={() => setBreakTime(false)} /> : null}

      {celebration ? (
        <Celebration
          seed={sessionId * 7 + (celebration === "topic" ? 3 : GAMES.findIndex((game) => game.id === celebration) * 101 + 11)}
          title={celebration === "topic" ? "Giỏi quá!" : "Siêu quá!"}
          message={
            celebration === "topic"
              ? `Ken đã xem hết ${topic.items.length} từ ${topic.name.toLowerCase()}!`
              : GAMES.find((game) => game.id === celebration)?.done ?? ""
          }
          replayLabel={celebration === "topic" ? "Học lại" : "Chơi tiếp"}
          onReplay={celebration === "topic" ? restartLearning : () => setCelebration(null)}
          games={suggestGames(celebration === "topic" ? null : celebration).map((game) => ({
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
