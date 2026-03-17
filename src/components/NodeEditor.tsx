import type { DialogueNode, Choice } from "../types/dialogue";
import type { GreetingMood } from "../data/standardGreetings";
import { getGreetingsForMood } from "../data/standardGreetings";
import { getFarewellsForMood } from "../data/standardFarewells";
import { getStandardQuestLines } from "../data/categories";

interface NodeEditorProps {
  node: DialogueNode;
  nodeIds: number[];
  genreId: string;
  moodId: GreetingMood;
  onChange: (node: DialogueNode) => void;
  isStartNode: boolean;
  isUnreachable?: boolean;
  onAddNodeForChoice?: (choiceIndex: number) => void;
  onRemoveNode?: () => void;
  showRemoveButton?: boolean;
}

export function NodeEditor({
  node,
  nodeIds,
  genreId,
  moodId,
  onChange,
  isStartNode,
  isUnreachable = false,
  onAddNodeForChoice,
  onRemoveNode,
  showRemoveButton,
}: NodeEditorProps) {
  const updateField = <K extends keyof DialogueNode>(
    field: K,
    value: DialogueNode[K]
  ) => {
    onChange({ ...node, [field]: value });
  };

  const updateChoice = (index: number, updates: Partial<Choice>) => {
    const choices = [...node.choices];
    choices[index] = { ...choices[index], ...updates };
    updateField("choices", choices);
  };

  const addChoice = () => {
    updateField("choices", [
      ...node.choices,
      { text: "New choice", next_id: -1 },
    ]);
  };

  const removeChoice = (index: number) => {
    const choices = node.choices.filter((_, i) => i !== index);
    updateField("choices", choices);
  };

  const reorderChoices = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const choices = [...node.choices];
    const [removed] = choices.splice(fromIndex, 1);
    choices.splice(toIndex, 0, removed);
    updateField("choices", choices);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
    e.dataTransfer.setData("application/json", JSON.stringify({ index }));
    (e.target as HTMLElement).closest(".choice-row")?.classList.add("dragging");
  };

  const handleDragEnd = () => {
    document.querySelectorAll(".choice-row").forEach((el) => {
      el.classList.remove("dragging", "drag-over");
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const row = e.currentTarget as HTMLElement;
    document.querySelectorAll(".choice-row.drag-over").forEach((el) => {
      if (el !== row) el.classList.remove("drag-over");
    });
    row.classList.add("drag-over");
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const row = e.currentTarget as HTMLElement;
    const related = e.relatedTarget as HTMLElement;
    if (related && row.contains(related)) return;
    row.classList.remove("drag-over");
  };

  const handleDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    document.querySelectorAll(".choice-row").forEach((el) => el.classList.remove("drag-over"));
    const fromIndex = parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (Number.isNaN(fromIndex) || fromIndex === toIndex) return;
    reorderChoices(fromIndex, toIndex);
  };

  const nextIdOptions = [
    { value: -1, label: "End conversation" },
    ...nodeIds
      .filter((id) => id !== node.id)
      .map((id) => ({ value: id, label: `Node ${id}` })),
  ];

  const linkedToIds = [
    ...new Set(
      node.choices.map((c) => c.next_id).filter((id): id is number => id >= 0)
    ),
  ].sort((a, b) => a - b);

  const treeMoodLabels: Record<string, string> = {
    friendly: "Friendly",
    neutral: "Neutral",
    hostile: "Angry / Hostile",
  };
  const effectiveMood = node.mood ?? moodId;

  return (
    <div className="node-editor">
      <header className="node-editor-header">
        <span className="node-id">Node {node.id}</span>
        {isStartNode && <span className="start-badge">Start</span>}
        {isUnreachable && (
          <span className="unreachable-badge" title="This node cannot be reached from the start node">
            ⚠ Unreachable from start
          </span>
        )}
        {showRemoveButton && onRemoveNode && (
          <button
            type="button"
            onClick={onRemoveNode}
            className="danger-btn node-remove-btn"
          >
            Remove this node
          </button>
        )}
      </header>

      {linkedToIds.length > 0 && (
        <div className="node-links-to">
          <span className="node-links-to-label">Links to:</span>{" "}
          {linkedToIds.map((id) => (
            <span key={id} className="node-links-to-badge">
              Node {id}
            </span>
          ))}
        </div>
      )}

      <div className="node-editor-body">
        <div className="node-editor-npc">
          <div className="field node-mood-field">
            <label htmlFor="node-mood">Mood (tone)</label>
            <select
              id="node-mood"
              value={node.mood ?? ""}
              onChange={(e) => {
                const val = e.target.value;
                updateField("mood", val === "" ? undefined : (val as GreetingMood));
              }}
              className="node-mood-select"
              title="Override mood for this node; Inherit uses NPC default"
            >
              <option value="">Inherit ({treeMoodLabels[moodId]})</option>
              <option value="friendly">Friendly</option>
              <option value="neutral">Neutral</option>
              <option value="hostile">Angry / Hostile</option>
            </select>
            <span className="node-mood-hint">Change tone mid-flow</span>
          </div>
          <div className="field">
            <label>NPC Name</label>
            <input
              type="text"
              value={node.npc_name}
              onChange={(e) => updateField("npc_name", e.target.value)}
              placeholder="Character name"
            />
          </div>
          <div className="field">
            <label>NPC Line</label>
            <textarea
              value={node.npc_line}
              onChange={(e) => updateField("npc_line", e.target.value)}
              placeholder="What the NPC says. Use {variable_name} for substitution."
              rows={3}
            />
            {(() => {
              const isQuestNode =
                (node.flowId === "quest-offer-flow" ||
                  node.flowId === "quest-complete-flow") &&
                node.flowNodeIndex !== undefined;
              const questLines = isQuestNode
                ? getStandardQuestLines(
                    node.flowId!,
                    node.flowNodeIndex!,
                    genreId
                  )
                : [];
              const isFarewellNode = node.flowId === "farewell";
              const isServiceNode =
                (node.flowId === "service-shop-flow" ||
                  node.flowId === "service-info-flow" ||
                  node.flowId === "flavor-raincheck" ||
                  node.flowId === "flavor-topic") &&
                node.flowNodeIndex !== undefined;
              const farewells = isFarewellNode
                ? getFarewellsForMood(genreId, effectiveMood)
                : [];
              const serviceLines = isServiceNode
                ? getStandardQuestLines(
                    node.flowId!,
                    node.flowNodeIndex!,
                    genreId
                  )
                : [];
              const greetings =
                !isQuestNode && !isFarewellNode && !isServiceNode
                  ? getGreetingsForMood(genreId, effectiveMood)
                  : [];
              if (questLines.length > 0) {
                return (
                  <div className="standard-greeting-picker">
                    <label htmlFor="standard-quest-line">
                      Use standard quest line
                    </label>
                    <select
                      id="standard-quest-line"
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          updateField("npc_line", val);
                          e.target.value = "";
                        }
                      }}
                      className="standard-greeting-select"
                      title="Replace NPC line with a quest variant"
                    >
                      <option value="">— Pick a quest line —</option>
                      {questLines.map(({ mood, label, line }) => (
                        <option key={`${mood}-${line}`} value={line}>
                          [{label}] {line}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              if (serviceLines.length > 0) {
                const serviceLabel =
                  node.flowId === "service-shop-flow"
                    ? "Use standard shop line"
                    : node.flowId === "service-info-flow"
                    ? "Use standard information line"
                    : node.flowId === "flavor-raincheck"
                    ? "Use standard rain check"
                    : "Use standard open question";
                return (
                  <div className="standard-greeting-picker">
                    <label htmlFor="standard-service-line">{serviceLabel}</label>
                    <select
                      id="standard-service-line"
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          updateField("npc_line", val);
                          e.target.value = "";
                        }
                      }}
                      className="standard-greeting-select"
                      title="Replace NPC line with a service variant"
                    >
                      <option value="">— Pick a line —</option>
                      {serviceLines.map(({ mood, label, line }) => (
                        <option key={`${mood}-${line}`} value={line}>
                          [{label}] {line}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              if (farewells.length > 0) {
                return (
                  <div className="standard-greeting-picker">
                    <label htmlFor="standard-farewell">
                      Use standard farewell
                    </label>
                    <select
                      id="standard-farewell"
                      value=""
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        if (!Number.isNaN(idx) && farewells[idx]) {
                          const f = farewells[idx];
                          updateField("npc_line", f.npc_line);
                          if (node.choices.length > 0) {
                            const choices = [...node.choices];
                            choices[0] = { ...choices[0], text: f.player_choice };
                            updateField("choices", choices);
                          }
                          e.target.value = "";
                        }
                      }}
                      className="standard-greeting-select"
                      title="Replace with a farewell for current mood"
                    >
                      <option value="">— Pick a farewell —</option>
                      {farewells.map((f, i) => (
                        <option key={i} value={i}>
                          {f.npc_line} → {f.player_choice}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              if (greetings.length > 0) {
                return (
                  <div className="standard-greeting-picker">
                    <label htmlFor="standard-greeting">
                      Use standard greeting
                    </label>
                    <select
                      id="standard-greeting"
                      value=""
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          updateField("npc_line", val);
                          e.target.value = "";
                        }
                      }}
                      className="standard-greeting-select"
                      title="Replace NPC line with a greeting for current mood"
                    >
                      <option value="">— Pick a greeting —</option>
                      {greetings.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </div>
        <div className="choices-section">
        <div className="choices-header">
          <label>Player Responses</label>
          <button type="button" onClick={addChoice} className="add-choice-btn">
            + Add choice
          </button>
        </div>
        <ul className="choices-list">
          {node.choices.map((choice, i) => (
            <li
              key={i}
              className="choice-row"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, i)}
            >
              <span
                className="choice-drag-handle"
                draggable
                onDragStart={(e) => handleDragStart(e, i)}
                onDragEnd={handleDragEnd}
                title="Drag to reorder"
                aria-label="Drag to reorder"
              >
                ⋮⋮
              </span>
              <input
                type="text"
                value={choice.text}
                onChange={(e) => updateChoice(i, { text: e.target.value })}
                placeholder="What the player says"
                className="choice-text"
              />
              <select
                value={choice.next_id}
                onChange={(e) =>
                  updateChoice(i, { next_id: Number(e.target.value) })
                }
              >
                {nextIdOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {onAddNodeForChoice && (
                <button
                  type="button"
                  onClick={() => onAddNodeForChoice(i)}
                  className="add-node-for-choice-btn"
                  title="Add a new node and link this choice to it"
                >
                  Add node
                </button>
              )}
              <button
                type="button"
                onClick={() => removeChoice(i)}
                className="remove-btn"
                title="Remove choice"
                aria-label="Remove choice"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        </div>
      </div>
    </div>
  );
}
