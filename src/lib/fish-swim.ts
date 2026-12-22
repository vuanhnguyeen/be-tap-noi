/**
 * Free-swimming fish for the "Câu cá" game.
 *
 * Each fish heads for a point near the far side of the pond, at a new depth, so it swims
 * on a slant. It steers smoothly, so near the wall it curves round, turns its head and
 * swims back. Fish stay inside the pond, keep to their own band of water and nudge apart
 * if they get too close, so pictures are rarely covered.
 *
 * Positions are written straight to the DOM (transform + CSS variables) every frame,
 * so React does not re-render while the fish swim.
 */

export type Swimmer = {
  /** 0–1 across the free width / free height of the pond. */
  x: number;
  y: number;
  /** Velocity in px per second. */
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  /** Centre of this fish's band of water, 0 (top) – 1 (bottom). */
  home: number;
  facingLeft: boolean;
  /** Fraction of the pond's width swum per second. */
  pace: number;
};

/** How far above/below its home depth a fish may wander (fraction of free height). */
const BAND = 0.2;
/** How quickly a fish steers towards its target (per second). Lower = wider turns. */
const STEER = 1.7;
/** Steepest slant the body is drawn at. */
const MAX_TILT = 24;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const between = (min: number, max: number) => min + Math.random() * (max - min);

function pickTarget(swimmer: Swimmer) {
  // Head for the opposite side, at a different depth, so the path is diagonal.
  swimmer.targetX = swimmer.x > 0.5 ? between(0, 0.1) : between(0.9, 1);
  const direction = swimmer.y > swimmer.home ? -1 : swimmer.y < swimmer.home ? 1 : Math.random() < 0.5 ? -1 : 1;
  swimmer.targetY = clamp(swimmer.home + direction * between(BAND * 0.45, BAND), 0, 1);
}

export function createSwimmers(count: number, rows: number[], startX: number[], facingLeft: boolean[]): Swimmer[] {
  return Array.from({ length: count }, (_, index) => {
    const home = count > 1 ? (rows[index] ?? index) / (count - 1) : 0.5;
    const swimmer: Swimmer = {
      x: clamp(startX[index] ?? 0.5, 0.05, 0.95),
      y: home,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: home,
      home,
      facingLeft: facingLeft[index] ?? false,
      pace: between(0.15, 0.2),
    };

    // First target is on the side the fish is facing.
    swimmer.targetX = swimmer.facingLeft ? between(0, 0.1) : between(0.9, 1);
    swimmer.targetY = clamp(home + (Math.random() < 0.5 ? -1 : 1) * between(BAND * 0.45, BAND), 0, 1);
    return swimmer;
  });
}

/** Writes one swimmer's position, facing and slant onto its element. */
function draw(element: HTMLElement, swimmer: Swimmer, freeW: number, freeH: number) {
  element.style.transform = `translate(${(swimmer.x * freeW).toFixed(1)}px, ${(swimmer.y * freeH).toFixed(1)}px)`;

  const facing = swimmer.facingLeft ? "left" : "right";

  if (element.dataset.facing !== facing) {
    element.dataset.facing = facing;
  }

  const speed = Math.hypot(swimmer.vx, swimmer.vy);
  const slant = speed > 1 ? (Math.atan2(swimmer.vy, Math.abs(swimmer.vx)) * 180) / Math.PI : 0;
  const tilt = clamp(slant, -MAX_TILT, MAX_TILT) * (swimmer.facingLeft ? -1 : 1);
  element.style.setProperty("--tilt", `${tilt.toFixed(1)}deg`);
}

type PondSize = { width: number; height: number };

function measure(pond: HTMLElement, element: HTMLElement): PondSize & { freeW: number; freeH: number } {
  const width = pond.clientWidth;
  const height = pond.clientHeight;

  return {
    width,
    height,
    freeW: Math.max(1, width - element.offsetWidth),
    freeH: Math.max(1, height - element.offsetHeight),
  };
}

/** Places the fish where their swimmers are, without moving them. */
export function placeSwimmers(pond: HTMLElement, elements: HTMLElement[], swimmers: Swimmer[]) {
  elements.forEach((element, index) => {
    const swimmer = swimmers[index];

    if (element && swimmer) {
      const { freeW, freeH } = measure(pond, element);
      draw(element, swimmer, freeW, freeH);
    }
  });
}

/** Starts the swim loop; returns a function that stops it (positions are kept). */
export function startSwimming(pond: HTMLElement, elements: HTMLElement[], swimmers: Swimmer[]): () => void {
  let frame = 0;
  let last = performance.now();

  const step = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const sizes = elements.map((element) => (element ? measure(pond, element) : null));

    swimmers.forEach((swimmer, index) => {
      const size = sizes[index];

      if (!size) {
        return;
      }

      const { width, freeW, freeH } = size;
      const speed = width * swimmer.pace;
      const dx = (swimmer.targetX - swimmer.x) * freeW;
      const dy = (swimmer.targetY - swimmer.y) * freeH;
      const distance = Math.hypot(dx, dy) || 1;

      // Steer gently towards the target: this is what makes the curved U-turns.
      const blend = Math.min(1, STEER * dt);
      swimmer.vx += ((dx / distance) * speed - swimmer.vx) * blend;
      swimmer.vy += ((dy / distance) * speed - swimmer.vy) * blend;

      // Nudge apart from any fish that is about to overlap this one.
      const element = elements[index];
      swimmers.forEach((other, otherIndex) => {
        const otherSize = sizes[otherIndex];

        if (otherIndex === index || !otherSize || !element) {
          return;
        }

        const gapX = Math.abs(swimmer.x * freeW - other.x * otherSize.freeW);
        const gapY = swimmer.y * freeH - other.y * otherSize.freeH;

        if (gapX < element.offsetWidth * 0.9 && Math.abs(gapY) < element.offsetHeight) {
          swimmer.vy += (gapY >= 0 ? 1 : -1) * speed * 2.5 * dt;
        }
      });

      swimmer.x = clamp(swimmer.x + (swimmer.vx * dt) / freeW, 0, 1);
      swimmer.y = clamp(swimmer.y + (swimmer.vy * dt) / freeH, 0, 1);

      // Turn the head only once the fish is clearly going the other way.
      if (swimmer.vx < -speed * 0.15) {
        swimmer.facingLeft = true;
      } else if (swimmer.vx > speed * 0.15) {
        swimmer.facingLeft = false;
      }

      if (distance < speed * 0.3) {
        pickTarget(swimmer);
      }

      if (element) {
        draw(element, swimmer, freeW, freeH);
      }
    });

    frame = requestAnimationFrame(step);
  };

  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
