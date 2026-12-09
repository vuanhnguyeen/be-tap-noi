import type { CSSProperties } from "react";

const COLORS = ["#FF6B6B", "#FFB020", "#FFD93D", "#3DDC97", "#4DA8FF", "#A77BFF", "#FF7EB6"];
const SHAPES = ["dot", "star", "heart", "dot", "square"] as const;

/** Deterministic pseudo-random numbers so renders stay pure. */
function seeded(seed: number) {
  let state = (seed * 9301 + 49297) % 233280;

  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

type BurstProps = {
  /** Change this number to fire a new burst; 0 renders nothing. */
  burstKey: number;
  count?: number;
  spread?: number;
};

/** A one-shot shower of stars, hearts and confetti around the parent. */
export function Burst({ burstKey, count = 16, spread = 150 }: BurstProps) {
  if (!burstKey) {
    return null;
  }

  const random = seeded(burstKey);
  const particles = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + random() * 0.5;
    const distance = spread * (0.55 + random() * 0.45);

    return {
      shape: SHAPES[index % SHAPES.length],
      style: {
        "--dx": `${Math.cos(angle) * distance}px`,
        "--dy": `${Math.sin(angle) * distance - 20}px`,
        "--spin": `${Math.round(random() * 540 - 270)}deg`,
        "--size": `${10 + Math.round(random() * 12)}px`,
        "--delay": `${Math.round(random() * 80)}ms`,
        "--color": COLORS[index % COLORS.length],
      } as CSSProperties,
    };
  });

  return (
    <span className="burst" key={burstKey} aria-hidden="true">
      {particles.map((particle, index) => (
        <i key={index} className={`burst-bit burst-${particle.shape}`} style={particle.style} />
      ))}
    </span>
  );
}

type ConfettiRainProps = {
  seed?: number;
  count?: number;
};

/** Full-screen falling confetti for big celebrations. */
export function ConfettiRain({ seed = 7, count = 42 }: ConfettiRainProps) {
  const random = seeded(seed);

  return (
    <span className="confetti-rain" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i
          key={index}
          className={`confetti-bit burst-${SHAPES[index % SHAPES.length]}`}
          style={
            {
              "--x": `${Math.round(random() * 100)}vw`,
              "--drift": `${Math.round(random() * 120 - 60)}px`,
              "--spin": `${Math.round(random() * 720 - 360)}deg`,
              "--size": `${10 + Math.round(random() * 14)}px`,
              "--delay": `${Math.round(random() * 1400)}ms`,
              "--duration": `${2400 + Math.round(random() * 1800)}ms`,
              "--color": COLORS[index % COLORS.length],
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
