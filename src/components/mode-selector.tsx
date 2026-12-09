import { ListOrdered, Shuffle } from "lucide-react";
import type { LearningMode } from "@/types/learning";

type ModeSelectorProps = {
  mode: LearningMode;
  onChange: (mode: LearningMode) => void;
};

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  return (
    <div role="group" aria-label="Thứ tự thẻ" className="parent-segment">
      <button type="button" onClick={() => onChange("sequential")} aria-pressed={mode === "sequential"}>
        <ListOrdered aria-hidden="true" /> Theo thứ tự
      </button>
      <button type="button" onClick={() => onChange("random")} aria-pressed={mode === "random"}>
        <Shuffle aria-hidden="true" /> Ngẫu nhiên
      </button>
    </div>
  );
}
