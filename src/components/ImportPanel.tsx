import { useRef } from "react";
import { parseTreeFromJson, type DialogueTree } from "../types/dialogue";

interface ImportPanelProps {
  onImport: (tree: DialogueTree) => void;
  onMapNameFromFile?: (name: string) => void;
}

export function ImportPanel({ onImport, onMapNameFromFile }: ImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result;
        if (typeof text !== "string") {
          alert("Could not read file.");
          return;
        }
        const tree = parseTreeFromJson(text);
        onImport(tree);
        const baseName = file.name.replace(/\.json$/i, "");
        if (baseName && onMapNameFromFile) {
          onMapNameFromFile(baseName);
        }
      } catch (err) {
        alert(err instanceof Error ? err.message : "Invalid dialogue JSON");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  return (
    <section className="import-panel">
      <h2>Import</h2>
      <p className="help">Load a dialogue tree from JSON to edit</p>
      <div className="import-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="import-file-input"
          aria-hidden
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="secondary-btn"
        >
          Load JSON file
        </button>
      </div>
    </section>
  );
}
