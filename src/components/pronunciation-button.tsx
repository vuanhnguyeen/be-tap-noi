import { Volume2 } from "lucide-react";

type PronunciationButtonProps = {
  onClick: () => void;
  isPlaying: boolean;
  ariaLabel: string;
  label?: string;
  variant?: "vietnamese" | "english";
};

export function PronunciationButton({
  onClick,
  isPlaying,
  ariaLabel,
  label = "Nghe",
  variant = "vietnamese",
}: PronunciationButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`listen-button listen-button--${variant}`}
      data-playing={isPlaying}
    >
      <span className="listen-icon"><Volume2 aria-hidden="true" /></span>
      <span className="listen-label">{label}</span>
      <span className="sound-bars" aria-hidden="true"><i /><i /><i /></span>
    </button>
  );
}
