"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Burst } from "@/components/burst";
import { GameScore, MascotBubble } from "@/components/game-parts";
import { LearningImage } from "@/components/learning-image";
import { type TapGameProps, useTapGame } from "@/hooks/use-tap-game";
import { pickChoices } from "@/lib/game-round";
import { sfx } from "@/lib/sfx";

/** Share of foam that must be wiped before the rest melts away by itself. */
const CLEAN_ENOUGH = 0.62;
/** The foam is drawn at this fraction of the screen size: cheaper to check, looks the same. */
const FOAM_SCALE = 0.5;

type Round = { id: number; target: number };

function makeRound(length: number, previousTarget: number | null, id: number): Round {
  return { id, target: pickChoices(length, previousTarget, 1).target };
}

/** Deterministic random numbers, so each round's foam is stable while it is drawn. */
function seeded(seed: number) {
  let state = (seed * 9301 + 49297) % 233280;

  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

/** The foam is read back often, so ask the browser to keep it in memory. */
const foamContext = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true });

function paintFoam(canvas: HTMLCanvasElement, seed: number) {
  const context = foamContext(canvas);

  if (!context) {
    return;
  }

  const { width, height } = canvas;
  const random = seeded(seed);
  context.globalCompositeOperation = "source-over";
  context.fillStyle = "#eef6ff";
  context.fillRect(0, 0, width, height);

  // Lots of overlapping soap bubbles.
  const base = Math.min(width, height);
  const count = Math.round((width * height) / (base * base * 0.012));

  for (let i = 0; i < count; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = base * (0.06 + random() * 0.07);
    const gradient = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.7, "#f3f9ff");
    gradient.addColorStop(1, "#d3e7fa");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(170, 205, 240, 0.8)";
    context.lineWidth = Math.max(1, base * 0.004);
    context.stroke();
  }
}

/** Fraction of the foam that has been wiped away (checks a coarse grid of pixels). */
function cleanedShare(canvas: HTMLCanvasElement): number {
  const context = foamContext(canvas);

  if (!context) {
    return 0;
  }

  const { width, height } = canvas;
  const data = context.getImageData(0, 0, width, height).data;
  const step = 6;
  let total = 0;
  let clear = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      total += 1;

      if (data[(y * width + x) * 4 + 3] < 40) {
        clear += 1;
      }
    }
  }

  return total ? clear / total : 0;
}

type FlyingBubble = { id: number; x: number; y: number };

/**
 * "Tắm bọt": a friend is hidden under soap foam. Rub anywhere to wipe it off; when it is
 * clean enough the rest melts away, the friend sparkles and Bông says its name.
 */
export function BathGame(props: TapGameProps) {
  const { items, isPlaying, soundEnabled } = props;
  const { round, target, solved, score, say, choose, cargo, trips } = useTapGame({
    ...props,
    makeRound,
    successSound: () => {
      sfx.sparkle();
      window.setTimeout(() => sfx.yay(), 180);
    },
    sayAgainAfter: 700,
    showAnswerFor: 2600,
  });

  const tubRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastCheckRef = useRef(0);
  const lastSoundRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [started, setStarted] = useState(false);
  const [bubbles, setBubbles] = useState<FlyingBubble[]>([]);
  const roundId = round?.id;

  // Fresh foam for every round, sized to the tub.
  useEffect(() => {
    const tub = tubRef.current;
    const canvas = canvasRef.current;

    if (!tub || !canvas || roundId === undefined) {
      return;
    }

    const draw = () => {
      canvas.width = Math.max(1, Math.round(tub.clientWidth * FOAM_SCALE));
      canvas.height = Math.max(1, Math.round(tub.clientHeight * FOAM_SCALE));
      paintFoam(canvas, roundId * 17 + 3);
    };

    draw();
    const reset = window.setTimeout(() => {
      setProgress(0);
      setStarted(false);
    }, 0);
    const observer = new ResizeObserver(() => {
      // Only repaint when the size really changed (e.g. rotating the iPad).
      if (Math.abs(canvas.width - tub.clientWidth * FOAM_SCALE) > 4) {
        draw();
        setProgress(0);
      }
    });
    observer.observe(tub);

    return () => {
      window.clearTimeout(reset);
      observer.disconnect();
    };
  }, [roundId]);

  const wipe = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const context = canvas ? foamContext(canvas) : null;

      if (!canvas || !context || solved) {
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;
      const brush = Math.min(canvas.width, canvas.height) * 0.12;
      const last = lastPointRef.current ?? { x, y };

      // A thick round line from the last point, so fast swipes leave no gaps.
      context.globalCompositeOperation = "destination-out";
      context.lineCap = "round";
      context.lineJoin = "round";
      context.lineWidth = brush * 2;
      context.beginPath();
      context.moveTo(last.x, last.y);
      context.lineTo(x + 0.01, y);
      context.stroke();
      lastPointRef.current = { x, y };

      const now = performance.now();

      if (soundEnabled && now - lastSoundRef.current > 220) {
        lastSoundRef.current = now;
        sfx.scrub();
      }

      if (now - lastCheckRef.current > 160) {
        lastCheckRef.current = now;
        const share = cleanedShare(canvas);
        setProgress(share);

        // Little bubbles fly off the finger.
        setBubbles((list) => [...list.slice(-5), { id: now, x: clientX - rect.left, y: clientY - rect.top }]);

        if (share >= CLEAN_ENOUGH && round) {
          choose(round.target);
        }
      }
    },
    [choose, round, solved, soundEnabled],
  );

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    lastPointRef.current = null;
    setStarted(true);
    wipe(event.clientX, event.clientY);
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.buttons === 0 && event.pointerType === "mouse") {
      return;
    }

    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    wipe(event.clientX, event.clientY);
  };

  if (!round || !target) {
    return <div className="bath bath--loading" aria-hidden="true" />;
  }

  const shown = solved ? 1 : Math.min(1, progress / CLEAN_ENOUGH);

  return (
    <div className="bath" data-solved={solved}>
      <MascotBubble
        label={solved ? "Sạch bong rồi!" : "Ken chà sạch bọt nào!"}
        word={solved ? target.name : "Ai trốn trong bọt?"}
        mood={solved ? "happy" : isPlaying ? "talking" : "idle"}
        isPlaying={isPlaying}
        onReplay={solved ? () => say(target) : undefined}
        replayLabel={`Nghe lại: ${target.name}`}
      />

      <div className="tub" ref={tubRef} key={round.id}>
        <span className="tub-picture">
          <LearningImage item={items[round.target]} size="tile" />
        </span>
        <canvas
          ref={canvasRef}
          className="tub-foam"
          aria-label="Lớp bọt: chà để lau sạch"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => {
            lastPointRef.current = null;
          }}
        />
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className="tub-flying-bubble"
            style={{ left: bubble.x, top: bubble.y } as CSSProperties}
            onAnimationEnd={() => setBubbles((list) => list.filter((entry) => entry.id !== bubble.id))}
            aria-hidden="true"
          />
        ))}
        {!started && !solved ? <span className="tub-hint" aria-hidden="true">🧽</span> : null}
        {solved ? (
          <>
            <span className="tub-sparkles" aria-hidden="true">✨</span>
            <Burst burstKey={round.id * 10 + 4} count={22} spread={170} />
          </>
        ) : null}
      </div>

      <div className="bath-meter" aria-label={`Đã sạch ${Math.round(shown * 100)} phần trăm`}>
        <span aria-hidden="true">🫧</span>
        <span className="bath-meter-track"><span style={{ width: `${Math.round(shown * 100)}%` }} /></span>
        <span aria-hidden="true">✨</span>
      </div>

      <GameScore score={score} cargo={cargo.map((index) => items[index])} trip={trips} label="Đã tắm sạch cho" unit="bạn" />
    </div>
  );
}
