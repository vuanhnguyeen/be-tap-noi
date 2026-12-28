"use client";

import type { CSSProperties } from "react";
import { LayoutGrid } from "lucide-react";
import { MascotBubble } from "@/components/game-parts";
import { GAMES, type GameId, type GameInfo } from "@/components/game-registry";

type GameMenuProps = {
  onPick: (game: GameId) => void;
};

/** Big, colourful tiles: one per game. */
export function GameMenu({ onPick }: GameMenuProps) {
  return (
    <div className="game-menu">
      <MascotBubble label="Bông có nhiều trò lắm!" word="Ken muốn chơi gì?" mood="talking" />
      <div className="game-tiles">
        {GAMES.map(({ id, label, icon: Icon, color }, index) => (
          <button
            key={id}
            type="button"
            className="game-tile"
            data-color={color}
            style={{ "--i": index } as CSSProperties}
            onClick={() => onPick(id)}
          >
            <span className="game-tile-icon"><Icon aria-hidden="true" /></span>
            <span className="game-tile-label">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type GameBarProps = {
  game: GameInfo;
  onBack: () => void;
};

/** Shown above a game: which game this is, and a way back to the menu. */
export function GameBar({ game, onBack }: GameBarProps) {
  const Icon = game.icon;

  return (
    <div className="game-bar">
      <button type="button" className="game-bar-back" onClick={onBack} aria-label="Chọn trò khác">
        <LayoutGrid aria-hidden="true" />
      </button>
      <span className="game-bar-title" data-color={game.color}>
        <Icon aria-hidden="true" /> {game.label}
      </span>
    </div>
  );
}
