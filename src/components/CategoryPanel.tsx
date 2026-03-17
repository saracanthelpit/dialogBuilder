import { useState } from "react";
import type { StarterFlow } from "../data/categories";
import { categories, getFlowNodesForGenre } from "../data/categories";
import { getRandomGreeting } from "../data/standardGreetings";
import { getRandomFarewell } from "../data/standardFarewells";

interface CategoryPanelProps {
  npcName: string;
  genreId: string;
  moodId: string;
  onAddFlow: (flow: StarterFlow) => void;
}

export function CategoryPanel({
  npcName,
  genreId,
  moodId,
  onAddFlow,
}: CategoryPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>("greetings");

  const addFlow = (flow: StarterFlow, categoryId: string) => {
    const mood = moodId as "neutral" | "friendly" | "hostile";
    let nodes = getFlowNodesForGenre(flow, genreId, mood);
    if (categoryId === "greetings" && nodes.length > 0) {
      const randomGreeting = getRandomGreeting(
        genreId,
        moodId as "neutral" | "friendly" | "hostile"
      );
      if (randomGreeting) {
        nodes = [
          { ...nodes[0], npc_line: randomGreeting },
          ...nodes.slice(1),
        ];
      }
    }
    if (categoryId === "goodbye" && nodes.length > 0) {
      const randomFarewell = getRandomFarewell(
        genreId,
        moodId as "neutral" | "friendly" | "hostile"
      );
      if (randomFarewell && nodes[0].choices.length > 0) {
        nodes = [
          {
            ...nodes[0],
            npc_line: randomFarewell.npc_line,
            choices: [
              { ...nodes[0].choices[0], text: randomFarewell.player_choice },
              ...nodes[0].choices.slice(1),
            ],
          },
          ...nodes.slice(1),
        ];
      }
    }
    const filledFlow: StarterFlow = {
      ...flow,
      nodes: nodes.map((node, i) => ({
        ...node,
        npc_name:
          node.npc_name === "{npc}" ? npcName || "NPC" : node.npc_name,
        flowId: flow.id,
        flowNodeIndex: i,
      })),
    };
    onAddFlow(filledFlow);
  };

  return (
    <section className="category-panel">
      <h2>Categories</h2>
      <p className="help">
        Add a small starter flow (a few nodes), then customize and connect
      </p>

      <div className="category-list">
        {categories.map((category) => (
          <div key={category.id} className="category-item">
            <button
              type="button"
              className="category-header"
              onClick={() =>
                setExpandedId(expandedId === category.id ? null : category.id)
              }
              aria-expanded={expandedId === category.id}
            >
              <span>{category.name}</span>
              <span className="expand-icon">
                {expandedId === category.id ? "−" : "+"}
              </span>
            </button>
            {expandedId === category.id && (
              <ul className="snippet-list">
                {category.flows.map((starterFlow) => {
                  const nodeCount = getFlowNodesForGenre(
                    starterFlow,
                    genreId,
                    moodId as "neutral" | "friendly" | "hostile"
                  ).length;
                  return (
                    <li key={starterFlow.id} className="snippet-item">
                      <button
                        type="button"
                        className="add-snippet-btn"
                        onClick={() => addFlow(starterFlow, category.id)}
                        title={`${nodeCount} nodes`}
                      >
                        {starterFlow.label}
                        <span className="flow-node-count">
                          ({nodeCount})
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
