"use client";

/**
 * Background music: the tracks play one after another in an order shuffled once per
 * page load (e.g. 2-1-3), and the playlist then repeats in that same order.
 *
 * Volume goes through Web Audio because iPhone/iPad Safari ignores `audio.volume`.
 * The music stays quiet and dips further whenever a word is being spoken.
 */

/** CC0 tracks from OpenGameArt — see THIRD_PARTY_LICENSES.md. */
export const MUSIC_TRACKS = [
  "/audio/music/happy-clappy-loop.mp3",
  "/audio/music/kindy-song.mp3",
  "/audio/music/children-activity.mp3",
];

/** Normal music level (0–1), kept low so the voice always comes first. */
const BASE_VOLUME = 0.16;
/** Level while a word is being read aloud. */
const DUCKED_VOLUME = 0.035;
const FADE_SECONDS = 0.45;

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

class MusicPlayer {
  /** Shuffled once, when the app loads. */
  readonly order = shuffle(MUSIC_TRACKS);
  private index = 0;
  private audio: HTMLAudioElement | null = null;
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private unlocked = false;
  private wanted = false;
  private ducked = false;
  private hidden = false;
  private pauseTimer: number | null = null;

  /** Call from a tap or key press: browsers only allow audio after a user gesture. */
  unlock() {
    if (this.unlocked) {
      return;
    }

    this.unlocked = true;
    this.build();
    this.update();
  }

  /** Whether music should be heard (music setting on and sound on). */
  setWanted(wanted: boolean) {
    this.wanted = wanted;
    this.update();
  }

  setDucked(ducked: boolean) {
    this.ducked = ducked;
    this.fadeTo(this.targetVolume());
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.update();
  }

  private targetVolume() {
    return this.ducked ? DUCKED_VOLUME : BASE_VOLUME;
  }

  private build() {
    if (this.audio || typeof window === "undefined") {
      return;
    }

    const audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("ended", () => this.next());
    audio.addEventListener("error", () => this.next());
    this.audio = audio;

    const AudioContextClass =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (AudioContextClass) {
      try {
        this.context = new AudioContextClass();
        const source = this.context.createMediaElementSource(audio);
        this.gain = this.context.createGain();
        this.gain.gain.value = 0;
        source.connect(this.gain).connect(this.context.destination);
      } catch {
        // Fall back to the element's own volume (works everywhere except iOS).
        this.context = null;
        this.gain = null;
      }
    }

    if (!this.gain) {
      audio.volume = 0;
    }

    this.load();
  }

  private load() {
    if (this.audio) {
      this.audio.src = this.order[this.index];
    }
  }

  private next() {
    this.index = (this.index + 1) % this.order.length;
    this.load();

    if (this.shouldPlay()) {
      void this.audio?.play().catch(() => undefined);
    }
  }

  private shouldPlay() {
    return this.unlocked && this.wanted && !this.hidden;
  }

  private update() {
    const audio = this.audio;

    if (!audio) {
      return;
    }

    if (this.shouldPlay()) {
      if (this.pauseTimer !== null) {
        window.clearTimeout(this.pauseTimer);
        this.pauseTimer = null;
      }

      void this.context?.resume().catch(() => undefined);
      void audio.play().catch(() => undefined);
      this.fadeTo(this.targetVolume());
      return;
    }

    this.fadeTo(0);

    if (this.pauseTimer === null) {
      this.pauseTimer = window.setTimeout(() => {
        this.pauseTimer = null;

        if (!this.shouldPlay()) {
          audio.pause();
        }
      }, FADE_SECONDS * 1000 + 50);
    }
  }

  private fadeTo(volume: number) {
    if (this.gain && this.context) {
      const now = this.context.currentTime;
      this.gain.gain.cancelScheduledValues(now);
      this.gain.gain.setValueAtTime(this.gain.gain.value, now);
      this.gain.gain.linearRampToValueAtTime(volume, now + FADE_SECONDS);
      return;
    }

    if (this.audio) {
      this.audio.volume = volume;
    }
  }
}

let player: MusicPlayer | null = null;

/** The one shared player (created in the browser only). */
export function getMusicPlayer(): MusicPlayer | null {
  if (typeof window === "undefined") {
    return null;
  }

  player ??= new MusicPlayer();
  return player;
}

/** Fired by the pronunciation hook so the music can dip while a word is read. */
export const VOICE_EVENT = "be-tap-noi:voice";
