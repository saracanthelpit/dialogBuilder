import { useState, useMemo } from "react";
import type { DialogueNode } from "../types/dialogue";

interface NodeListProps {
  nodes: DialogueNode[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  startId: number;
  onAddNode: () => void;
  reachableNodeIds: Set<number>;
}

export function NodeList({
  nodes,
  selectedId,
  onSelect,
  startId,
  onAddNode,
  reachableNodeIds,
}: NodeListProps) {
  const [filter, setFilter] = useState("");
  const filteredNodes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter(
      (n) =>
        n.npc_name.toLowerCase().includes(q) ||
        n.npc_line.toLowerCase().includes(q)
    );
  }, [nodes, filter]);

  return (
    <section className="node-list">
      <header>
        <h2>Dialogue Nodes</h2>
        <button type="button" onClick={onAddNode} className="add-node-btn">
          + New node
        </button>
      </header>
      <div className="node-list-filter">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search NPC name or line…"
          className="node-list-filter-input"
          aria-label="Filter nodes by NPC name or line"
        />
      </div>
      <ul className="node-items">
        {filteredNodes.map((node) => {
          const isUnreachable = !reachableNodeIds.has(node.id);
          return (
            <li key={node.id}>
              <button
                type="button"
                className={`node-item ${selectedId === node.id ? "selected" : ""} ${
                  isUnreachable ? "unreachable" : ""
                }`}
                onClick={() => onSelect(node.id)}
                title={isUnreachable ? "Unreachable from start node" : undefined}
              >
                <span className="node-id">{node.id}</span>
                <span className="node-preview">
                  {node.npc_name}: {node.npc_line.slice(0, 40)}
                  {node.npc_line.length > 40 ? "…" : ""}
                </span>
                {isUnreachable && (
                  <span className="node-unreachable-warn" title="Unreachable from start node">
                    ⚠
                  </span>
                )}
                {node.id === startId && !isUnreachable && (
                  <span className="start-dot" title="Start node">●</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
