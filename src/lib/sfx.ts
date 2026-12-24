"use client";

/**
 * Small, friendly sound effects synthesised with Web Audio:
 * no extra files to download, and quiet enough not to drown out the voice.
 */
type Wave = OscillatorType;

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  const AudioContextClass =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  try {
    context ??= new AudioContextClass();

    if (context.state === "suspended") {
      void context.resume();
    }

    return context;
  } catch {
    return null;
  }
}

function tone(frequency: number, delay: number, duration: number, wave: Wave = "sine", volume = 0.14, slideTo?: number) {
  const ctx = getContext();

  if (!ctx) {
    return;
  }

  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);

  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

/** Short burst of filtered noise: the "pop!" of a balloon, or a splash with a low filter. */
function noisePop(volume = 0.32, filterType: BiquadFilterType = "bandpass", frequency = 1400, seconds = 0.12) {
  const ctx = getContext();

  if (!ctx) {
    return;
  }

  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = filterType;
  filter.frequency.value = frequency;
  filter.Q.value = 0.7;
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sfx = {
  /** Bubbly pop when a picture or toy is tapped. */
  pop() {
    tone(420, 0, 0.12, "sine", 0.16, 900);
  },
  /** A balloon bursts. */
  balloonPop() {
    noisePop();
    tone(180, 0, 0.1, "sine", 0.12, 90);
  },
  /** A fish is pulled out of the water: splash, then a bubbly "bloop". */
  splash() {
    noisePop(0.28, "lowpass", 900, 0.38);
    tone(300, 0.05, 0.18, "sine", 0.1, 700);
    tone(500, 0.2, 0.14, "sine", 0.07, 900);
  },
  /** A little head peeks out of its burrow: very soft, so it never drowns out the voice. */
  peek() {
    tone(620, 0, 0.09, "sine", 0.045, 940);
  },
  /** Caught one: springy "boing". */
  boing() {
    tone(220, 0, 0.28, "triangle", 0.12, 660);
    tone(330, 0.05, 0.22, "sine", 0.06, 990);
  },
  /** Scrubbing foam: a short, soft "squish" (call it at most a few times a second). */
  scrub() {
    noisePop(0.07, "lowpass", 1200 + Math.random() * 600, 0.09);
  },
  /** Everything is sparkling clean. */
  sparkle() {
    [1568, 2093, 2637].forEach((frequency, index) => tone(frequency, index * 0.07, 0.18, "triangle", 0.05));
  },
  /** Train whistle: two friendly "tu tu!". */
  toot() {
    [0, 0.42].forEach((delay) => {
      tone(392, delay, 0.32, "square", 0.045);
      tone(494, delay, 0.32, "square", 0.035);
      tone(587, delay, 0.32, "triangle", 0.04);
    });
  },
  /** Soft swish when moving to another card. */
  swish() {
    tone(260, 0, 0.14, "triangle", 0.06, 620);
  },
  /** A star was earned. */
  twinkle() {
    tone(1319, 0, 0.12, "triangle", 0.07);
    tone(1760, 0.07, 0.16, "triangle", 0.06);
  },
  /** Right answer: rising happy arpeggio. */
  yay() {
    [523, 659, 784, 1047].forEach((frequency, index) => tone(frequency, index * 0.08, 0.24, "triangle", 0.12));
  },
  /** Wrong answer: gentle, never scary. */
  oops() {
    tone(392, 0, 0.16, "sine", 0.09, 330);
    tone(330, 0.13, 0.2, "sine", 0.08, 294);
  },
  /** Finished a whole topic. */
  fanfare() {
    [523, 659, 784, 659, 784, 1047].forEach((frequency, index) =>
      tone(frequency, index * 0.11, index === 5 ? 0.5 : 0.18, "triangle", 0.12),
    );
  },
};

/** True once the page has had a tap or key press, so audio may autoplay. */
export function hasUserActivation(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return activation ? activation.hasBeenActive : true;
}
