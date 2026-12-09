import Image from "next/image";
import type { CSSProperties } from "react";
import type { LearningItem } from "@/types/learning";

type LearningImageProps = {
  item: LearningItem;
  /** Smaller rendering for quiz tiles. */
  size?: "large" | "tile";
};

export function LearningImage({ item, size = "large" }: LearningImageProps) {
  if (item.color) {
    return (
      <span className={`color-swatch color-swatch--${size}`} style={{ "--swatch": item.color } as CSSProperties} aria-label={item.name} role="img">
        <span className="color-swatch-face" aria-hidden="true">
          <i /><i /><b />
        </span>
      </span>
    );
  }

  return (
    <Image
      src={item.image}
      alt={item.name}
      width={320}
      height={320}
      preload={size === "large"}
      className={`learning-image learning-image--${size}`}
      draggable={false}
    />
  );
}
