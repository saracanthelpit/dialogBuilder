import type { Genre } from "../data/categories";
import { genres } from "../data/categories";

interface GenreSelectorProps {
  value: string;
  onChange: (genreId: string) => void;
}

export function GenreSelector({ value, onChange }: GenreSelectorProps) {
  return (
    <div className="genre-selector">
      <label htmlFor="genre-select">Genre (tone)</label>
      <select
        id="genre-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="genre-select"
      >
        {genres.map((g: Genre) => (
          <option key={g.id} value={g.id}>
            {g.label}
          </option>
        ))}
      </select>
    </div>
  );
}
