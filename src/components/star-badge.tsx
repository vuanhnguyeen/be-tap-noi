"use client";

import { Star } from "lucide-react";
import { useTotalStars } from "@/hooks/use-stars";

type StarBadgeProps = {
  /** Show this number instead of the total across all topics. */
  value?: number;
  bumpKey?: number;
};

export function StarBadge({ value, bumpKey = 0 }: StarBadgeProps) {
  const total = useTotalStars();
  const shown = value ?? total;

  return (
    <span className="star-badge" aria-label={`Ken có ${shown} ngôi sao`} data-bump={bumpKey % 2} key={bumpKey}>
      <Star aria-hidden="true" />
      <b>{shown}</b>
    </span>
  );
}
