type MascotMood = "idle" | "happy" | "talking";

type MascotProps = {
  mood?: MascotMood;
  className?: string;
};

/** "Bông", the little chick who cheers the child on. Original artwork, pure SVG. */
export function Mascot({ mood = "idle", className = "" }: MascotProps) {
  const happy = mood === "happy";

  return (
    <svg viewBox="0 0 120 124" className={`mascot ${className}`} data-mood={mood} aria-hidden="true">
      <defs>
        <radialGradient id="mascot-body" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#FFF3A8" />
          <stop offset="55%" stopColor="#FFD84A" />
          <stop offset="100%" stopColor="#FFB82E" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="116" rx="30" ry="5" className="mascot-shadow" />
      <g className="mascot-bounce">
        <g className="mascot-feet" fill="#FF8A3D">
          <ellipse cx="47" cy="106" rx="9" ry="5" />
          <ellipse cx="73" cy="106" rx="9" ry="5" />
        </g>
        <path className="mascot-wing mascot-wing-left" d="M24 66c-12 2-17 14-12 22 9-1 16-8 18-16z" fill="#FFC23A" />
        <path className="mascot-wing mascot-wing-right" d="M96 66c12 2 17 14 12 22-9-1-16-8-18-16z" fill="#FFC23A" />
        <circle cx="60" cy="66" r="40" fill="url(#mascot-body)" />
        <path d="M54 27c-3-9 3-15 9-12-6 1-6 7-3 11 2-7 10-9 13-4-6-1-9 3-9 7z" fill="#FFC23A" />
        {happy ? (
          <g fill="none" stroke="#3B2C4A" strokeWidth="4.5" strokeLinecap="round">
            <path d="M39 60q7-8 14 0" />
            <path d="M67 60q7-8 14 0" />
          </g>
        ) : (
          <g className="mascot-eyes">
            <ellipse cx="46" cy="59" rx="6.5" ry="7.5" fill="#3B2C4A" />
            <ellipse cx="74" cy="59" rx="6.5" ry="7.5" fill="#3B2C4A" />
            <circle cx="48.5" cy="56" r="2.4" fill="#fff" />
            <circle cx="76.5" cy="56" r="2.4" fill="#fff" />
          </g>
        )}
        <ellipse cx="36" cy="74" rx="7.5" ry="4.8" fill="#FF8FB1" opacity=".75" />
        <ellipse cx="84" cy="74" rx="7.5" ry="4.8" fill="#FF8FB1" opacity=".75" />
        {mood === "idle" ? (
          <path d="M53 70l7 7 7-7z" fill="#FF8A3D" stroke="#F0702A" strokeWidth="2" strokeLinejoin="round" />
        ) : (
          <g className="mascot-beak-open">
            {/* Open mouth between the two halves of the beak, with a little tongue. */}
            <path d="M52 71 Q60 69 68 71 L66 78 Q60 82 54 78 Z" fill="#8C2F45" />
            <g className="mascot-jaw">
              <ellipse cx="60" cy="79" rx="4.6" ry="2.4" fill="#FF8FA3" />
              <path
                d="M53.5 78 Q60 76.5 66.5 78 Q64.5 84 60 85 Q55.5 84 53.5 78Z"
                fill="#FF8A3D"
                stroke="#F0702A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
            <path
              d="M49.5 68.5 Q60 63.5 70.5 68.5 Q66 73.5 60 75 Q54 73.5 49.5 68.5Z"
              fill="#FF8A3D"
              stroke="#F0702A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
