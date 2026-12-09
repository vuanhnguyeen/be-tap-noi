"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BookOpen, ChevronDown, Gamepad2, SlidersHorizontal } from "lucide-react";
import type { Topic } from "@/types/learning";
import { BackHomeButton } from "@/components/back-home-button";
import { Celebration } from "@/components/celebration";
import { EmptyState } from "@/components/empty-state";
import { LearningCard } from "@/components/learning-card";
import { LearningControls } from "@/components/learning-controls";
import { ModeSelector } from "@/components/mode-selector";
import { QUIZ_GOAL, QuizGame } from "@/components/quiz-game";
import { SkyBackdrop } from "@/components/sky-backdrop";
import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { useLearningSession } from "@/hooks/use-learning-session";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useAutoSpeakPreference, useSoundPreference } from "@/hooks/use-sound-preference";
import { useTopicStars } from "@/hooks/use-stars";
import { hasUserActivation, sfx } from "@/lib/sfx";

type TopicLessonClientProps = {
  topic: Topic;
};

type Tab = "learn" | "play";
type CelebrationKind = "topic" | "quiz" | null;

const SWIPE_THRESHOLD = 40;

export function TopicLessonClient({ topic }: TopicLessonClientProps) {
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { autoSpeak, setAutoSpeak } = useAutoSpeakPreference();
  const { currentItem, progressLabel, mode, next, previous, setMode, restart } = useLearningSession(topic.items);
  const { play, playEnglish, stop, isPlaying, playingLanguage, isSupported } = usePronunciation();
  const stars = useTopicStars(topic.slug);

  const [tab, setTab] = useState<Tab>("learn");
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
        <button type="button" role="tab" aria-selected={tab === "play"} onClick={() => switchTab("play")}>
          <Gamepad2 aria-hidden="true" /> Tìm hình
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
        ) : (
          <QuizGame
            items={topic.items}
            soundEnabled={soundEnabled}
            isPlaying={isPlaying}
            play={play}
            stop={stop}
            onCorrect={(item) => {
              if (stars.earn(item.id)) {
                setStarKey((key) => key + 1);
              }
            }}
            onGoal={() => {
              setCelebration("quiz");

              if (soundEnabled) {
                sfx.fanfare();
              }
            }}
          />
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
          seed={sessionId + (celebration === "quiz" ? 101 : 3)}
          title={celebration === "topic" ? "Giỏi quá!" : "Siêu quá!"}
          message={
            celebration === "topic"
              ? `Bé đã xem hết ${topic.items.length} từ ${topic.name.toLowerCase()}!`
              : `Bé tìm đúng ${QUIZ_GOAL} hình liền!`
          }
          replayLabel={celebration === "topic" ? "Học lại" : "Chơi tiếp"}
          onReplay={celebration === "topic" ? restartLearning : () => setCelebration(null)}
          onPlayGame={
            celebration === "topic"
              ? () => {
                setCelebration(null);
                setTab("play");
              }
              : undefined
          }
        />
      ) : null}
    </main>
  );
}
