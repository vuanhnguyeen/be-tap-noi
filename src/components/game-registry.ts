import { Balloon, Bath, Droplets, Fish, Flashlight, Puzzle, Rabbit, Search, Shapes } from "lucide-react";
import { BalloonGame } from "@/components/balloon-game";
import { BathGame } from "@/components/bath-game";
import { BubbleGame } from "@/components/bubble-game";
import { FishGame } from "@/components/fish-game";
import { PeekGame } from "@/components/peek-game";
import { PuzzleGame } from "@/components/puzzle-game";
import { QuizGame } from "@/components/quiz-game";
import { PairGame } from "@/components/pair-game";
import { TorchGame } from "@/components/torch-game";
import { GAME_GOAL } from "@/lib/game-round";

/**
 * Every game, in the order shown on the game menu (easiest first).
 * `id` is saved as the last-used view, so keep existing ids stable.
 * `done` is the celebration message; null = free play, never celebrates.
 */
export const GAMES = [
  { id: "bubbles", label: "Bong bóng", icon: Droplets, color: "orange", Game: BubbleGame, done: null },
  { id: "bath", label: "Tắm bọt", icon: Bath, color: "aqua", Game: BathGame, done: `Ken tắm sạch cho ${GAME_GOAL} bạn!` },
  { id: "play", label: "Tìm đồ vật", icon: Search, color: "pink", Game: QuizGame, done: `Ken tìm đúng ${GAME_GOAL} hình liền!` },
  { id: "pairs", label: "Ghép đôi", icon: Shapes, color: "lime", Game: PairGame, done: "Ken tìm được đủ 3 cặp rồi!" },
  { id: "balloon", label: "Bóng bay", icon: Balloon, color: "blue", Game: BalloonGame, done: `Ken bắt được ${GAME_GOAL} quả bóng!` },
  { id: "fish", label: "Câu cá", icon: Fish, color: "teal", Game: FishGame, done: `Ken câu được ${GAME_GOAL} con cá!` },
  { id: "peek", label: "Ló đầu", icon: Rabbit, color: "grape", Game: PeekGame, done: `Ken bắt được ${GAME_GOAL} bạn ló đầu!` },
  { id: "torch", label: "Đèn pin", icon: Flashlight, color: "night", Game: TorchGame, done: "Ken tìm được hết các bạn!" },
  { id: "puzzle", label: "Ghép hình", icon: Puzzle, color: "lime", Game: PuzzleGame, done: `Ken ghép đúng ${GAME_GOAL} hình!` },
] as const;

export type GameInfo = (typeof GAMES)[number];
export type GameId = GameInfo["id"];

export const isGameId = (value: string): value is GameId => GAMES.some((game) => game.id === value);

/** A few other games to suggest after a celebration, starting after `current`. */
export function suggestGames(current: GameId | null, count = 3): GameInfo[] {
  const start = current ? GAMES.findIndex((game) => game.id === current) + 1 : 0;
  const others = [...GAMES.slice(start), ...GAMES.slice(0, start)].filter((game) => game.id !== current);
  return others.slice(0, count);
}
