import type { NpcMood } from "../types/dialogue";

const moods: { id: NpcMood; label: string }[] = [
  { id: "friendly", label: "Friendly" },
  { id: "neutral", label: "Neutral" },
  { id: "hostile", label: "Angry / Hostile" },
];

interface MoodSelectorProps {
  value: NpcMood;
  onChange: (mood: NpcMood) => void;
}

export function MoodSelector({ value, onChange }: MoodSelectorProps) {
  return (
    <div className="mood-selector">
      <label htmlFor="mood-select">NPC Mood</label>
      <select
        id="mood-select"
        value={value}
        onChange={(e) => onChange(e.target.value as NpcMood)}
        className="mood-select"
        title="Affects the tone of the NPC dialogue"
      >
        {moods.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
    </div>
  );
}
