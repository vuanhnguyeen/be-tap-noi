"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ChevronDown, Lock, Shell, SlidersHorizontal, Star, Tractor } from "lucide-react";
import { BackHomeButton } from "@/components/back-home-button";
import { Burst, ConfettiRain } from "@/components/burst";
import { LearningImage } from "@/components/learning-image";
import { Mascot } from "@/components/mascot";
import { MusicSwitch } from "@/components/music-switch";
import { SkyBackdrop } from "@/components/sky-backdrop";
import { SoundToggle } from "@/components/sound-toggle";
import { StarBadge } from "@/components/star-badge";
import { type PlacedSticker, type SceneId, usePlacedStickers, useStickerProgress } from "@/hooks/use-album";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { useSoundPreference } from "@/hooks/use-sound-preference";
import { sfx } from "@/lib/sfx";
import { STICKERS, type Sticker, starsToNext, stickerById } from "@/lib/stickers";

const SCENES: { id: SceneId; label: string; icon: typeof Tractor }[] = [
  { id: "farm", label: "Trang trại", icon: Tractor },
  { id: "ocean", label: "Đại dương", icon: Shell },
];

/** A sticker dropped this far outside the picture goes back to the tray. */
const OUTSIDE = 4;

function StickerArt({ sticker }: { sticker: Sticker }) {
  return (
    <span className="sticker-art" data-gold={sticker.gold}>
      <LearningImage item={sticker.item} size="tile" />
      {sticker.gold ? <span className="sticker-shine" aria-hidden="true">✨</span> : null}
    </span>
  );
}

/** Pick a spot that is as far as possible from the stickers already on the page. */
function freeSpot(others: PlacedSticker[]): { x: number; y: number } {
  let best = { x: 50, y: 50 };
  let bestGap = -1;

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const candidate = { x: 14 + Math.random() * 72, y: 16 + Math.random() * 68 };
    const gap = others.length
      ? Math.min(...others.map((other) => Math.hypot(other.x - candidate.x, (other.y - candidate.y) * 0.75)))
      : 100;

    if (gap > bestGap) {
      best = candidate;
      bestGap = gap;
    }
  }

  return best;
}

/** A new sticker on the page: a free spot and a playful tilt. */
function makePlacement(sticker: Sticker, scene: SceneId, others: PlacedSticker[]): PlacedSticker {
  const spot = freeSpot(others);
  return {
    key: `${sticker.id}-${Date.now()}`,
    sticker: sticker.id,
    scene,
    x: spot.x,
    y: spot.y,
    rotate: Math.round(Math.random() * 24 - 12),
  };
}

type Drag = { key: string; pointerId: number; startX: number; startY: number; moved: boolean };

/**
 * "Album của bé": every few stars unlock a new sticker. Tap a sticker in the tray to stick
 * it on the farm or ocean picture, drag it around, tap it to hear its name, or drag it off
 * the picture to take it back.
 */
export function AlbumClient() {
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { play, stop } = usePronunciation();
  const { totalStars, unlocked, seen, hasNew, markSeen } = useStickerProgress();
  const { placed, save } = usePlacedStickers();
  const [scene, setScene] = useState<SceneId>("farm");
  const [dragPos, setDragPos] = useState<{ key: string; x: number; y: number } | null>(null);
  const [tapped, setTapped] = useState<{ key: string; n: number } | null>(null);
  const [justPlaced, setJustPlaced] = useState<string | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);

  const onPage = placed.filter((entry) => entry.scene === scene);
  const unlockedStickers = STICKERS.slice(0, unlocked);
  const toNext = starsToNext(totalStars);
  const newStickers = STICKERS.slice(Math.min(seen, unlocked), unlocked);

  const say = (sticker: Sticker | undefined) => {
    if (sticker && soundEnabled) {
      stop();
      window.setTimeout(() => void play(sticker.item), 120);
    }
  };

  const stick = (sticker: Sticker) => {
    const placement = makePlacement(sticker, scene, onPage);
    save([...placed, placement]);
    setJustPlaced(placement.key);

    if (soundEnabled) {
      sfx.pop();
    }

    say(sticker);
  };

  const pointFor = (event: PointerEvent) => {
    const rect = sceneRef.current?.getBoundingClientRect();

    if (!rect) {
      return null;
    }

    return {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };
  };

  const onStickerDown = (event: PointerEvent<HTMLButtonElement>, entry: PlacedSticker) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { key: entry.key, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
  };

  const onStickerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 8) {
      return;
    }

    drag.moved = true;
    const point = pointFor(event);

    if (point) {
      setDragPos({ key: drag.key, x: point.x, y: point.y });
    }
  };

  const onStickerUp = (event: PointerEvent<HTMLButtonElement>, entry: PlacedSticker) => {
    const drag = dragRef.current;
    dragRef.current = null;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    if (!drag.moved) {
      // A tap: wiggle and say the name.
      setTapped((current) => ({ key: entry.key, n: (current?.n ?? 0) + 1 }));
      say(stickerById(entry.sticker));
      return;
    }

    const point = pointFor(event);
    setDragPos(null);

    if (!point) {
      return;
    }

    const outside = point.x < -OUTSIDE || point.x > 100 + OUTSIDE || point.y < -OUTSIDE || point.y > 100 + OUTSIDE;

    if (outside) {
      save(placed.filter((other) => other.key !== entry.key));

      if (soundEnabled) {
        sfx.swish();
      }

      return;
    }

    const x = Math.min(96, Math.max(4, point.x));
    const y = Math.min(95, Math.max(5, point.y));
    // Bring the moved sticker to the front.
    save([...placed.filter((other) => other.key !== entry.key), { ...entry, x, y }]);
  };

  return (
    <main className="screen album">
      <SkyBackdrop />

      <header className="topbar">
        <BackHomeButton />
        <h1 className="lesson-title album-title">
          <span className="album-title-icon" aria-hidden="true">📒</span>
          <span>Album</span>
        </h1>
        <div className="header-actions">
          <StarBadge />
          <SoundToggle soundEnabled={soundEnabled} onToggle={toggleSound} />
        </div>
      </header>

      <section className="album-body">
        <div className="album-progress">
          <Mascot mood="talking" className="album-mascot" />
          <div className="album-progress-text">
            <b>
              {toNext === null ? "Bé có đủ sticker rồi!" : `Thêm ${toNext} ⭐ nữa là có sticker mới!`}
            </b>
            <span className="album-progress-track">
              <span style={{ width: `${toNext === null ? 100 : ((5 - toNext) / 5) * 100}%` }} />
            </span>
            <small>
              {unlocked}/{STICKERS.length} sticker · học từ mới hoặc chơi đúng để có sao
            </small>
          </div>
        </div>

        <div className="lesson-tabs album-tabs" role="tablist" aria-label="Chọn tranh">
          {SCENES.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={scene === id} onClick={() => setScene(id)}>
              <Icon aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        <div className="album-scene" data-scene={scene} ref={sceneRef}>
          <span className="scene-art" aria-hidden="true">
            {scene === "farm" ? (
              <>
                <i className="farm-sun" /><i className="farm-cloud" /><i className="farm-hill farm-hill--back" />
                <i className="farm-barn"><b /></i><i className="farm-fence" /><i className="farm-hill farm-hill--front" />
              </>
            ) : (
              <>
                <i className="sea-rays" /><i className="sea-bubble sea-bubble--1" /><i className="sea-bubble sea-bubble--2" />
                <i className="sea-bubble sea-bubble--3" /><i className="sea-weed sea-weed--1" /><i className="sea-weed sea-weed--2" />
                <i className="sea-weed sea-weed--3" /><i className="sea-sand" />
              </>
            )}
          </span>

          {onPage.map((entry) => {
            const sticker = stickerById(entry.sticker);

            if (!sticker) {
              return null;
            }

            const position = dragPos?.key === entry.key ? dragPos : entry;

            return (
              <button
                key={entry.key}
                type="button"
                className="placed-sticker"
                data-dragging={dragPos?.key === entry.key}
                data-new={justPlaced === entry.key}
                aria-label={sticker.item.name}
                style={{ left: `${position.x}%`, top: `${position.y}%`, "--rotate": `${entry.rotate}deg` } as CSSProperties}
                onPointerDown={(event) => onStickerDown(event, entry)}
                onPointerMove={onStickerMove}
                onPointerUp={(event) => onStickerUp(event, entry)}
                onPointerCancel={() => {
                  dragRef.current = null;
                  setDragPos(null);
                }}
              >
                <span className="placed-sticker-wiggle" key={tapped?.key === entry.key ? tapped.n : 0}>
                  <StickerArt sticker={sticker} />
                </span>
              </button>
            );
          })}

          {!onPage.length ? <span className="album-empty">Chạm sticker bên dưới để dán vào tranh nhé!</span> : null}
        </div>

        <div className="sticker-tray" aria-label="Sticker của bé">
          {unlockedStickers.map((sticker) => {
            const used = onPage.some((entry) => entry.sticker === sticker.id);

            return (
              <button
                key={sticker.id}
                type="button"
                className="tray-sticker"
                data-used={used}
                data-new={newStickers.includes(sticker)}
                disabled={used}
                aria-label={used ? `${sticker.item.name} đã dán` : `Dán ${sticker.item.name}`}
                onClick={() => stick(sticker)}
              >
                <StickerArt sticker={sticker} />
              </button>
            );
          })}
          {STICKERS.slice(unlocked, unlocked + 3).map((sticker) => (
            <span key={sticker.id} className="tray-sticker tray-sticker--locked" aria-label="Sticker chưa mở">
              <Lock aria-hidden="true" />
            </span>
          ))}
        </div>

        <details className="parent-panel">
          <summary><SlidersHorizontal aria-hidden="true" /> Dành cho ba mẹ <ChevronDown aria-hidden="true" /></summary>
          <div className="parent-panel-body">
            <p className="parent-label">
              Cứ {5} sao (mỗi từ mới bé học hoặc chơi đúng) là mở 1 sticker. Kéo sticker ra ngoài tranh để gỡ.
            </p>
            <MusicSwitch />
            <button type="button" className="parent-reset" onClick={() => save(placed.filter((entry) => entry.scene !== scene))}>
              Gỡ hết sticker khỏi tranh này
            </button>
          </div>
        </details>
      </section>

      {hasNew && newStickers.length ? (
        <div className="celebrate" role="dialog" aria-modal="true" aria-labelledby="new-sticker-title">
          <ConfettiRain seed={unlocked} count={30} />
          <div className="celebrate-card new-sticker-card">
            <div className="new-sticker-show" data-count={Math.min(3, newStickers.length)}>
              {newStickers.slice(0, 3).map((sticker, index) => (
                <span key={sticker.id} className="new-sticker" style={{ "--n": index } as CSSProperties}>
                  <StickerArt sticker={sticker} />
                </span>
              ))}
              {newStickers.length > 3 ? <span className="new-sticker-more">+{newStickers.length - 3}</span> : null}
              <Burst burstKey={unlocked + 1} count={18} spread={140} />
            </div>
            <h2 id="new-sticker-title">Sticker mới!</h2>
            <p>
              <Star aria-hidden="true" className="inline-star" /> Bé được {newStickers.length > 1 ? `${newStickers.length} sticker` : "1 sticker"} nè!
            </p>
            <div className="celebrate-actions">
              <button
                type="button"
                className="chunky-button chunky-button--green"
                onClick={() => {
                  if (soundEnabled) {
                    sfx.fanfare();
                  }
                  markSeen();
                }}
              >
                Dán thôi!
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
