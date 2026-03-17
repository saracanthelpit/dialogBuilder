/**
 * Dialogue schema types - compatible with Godot testing tool
 * Supports {variable} substitution in npc_line
 */

export interface Choice {
  text: string;
  next_id: number; // -1 = end conversation
}

export interface DialogueNode {
  id: number;
  npc_name: string;
  npc_line: string;
  choices: Choice[];
  /** Override tree mood for this node; undefined = inherit from tree */
  mood?: NpcMood;
  /** Flow origin for standard-content picker (e.g. quest-offer-flow) */
  flowId?: string;
  /** Index of this node within the flow (0, 1, 2...) */
  flowNodeIndex?: number;
}

export type NpcMood = "friendly" | "hostile" | "neutral";

export interface DialogueTree {
  start_id: number;
  variables: Record<string, string>;
  nodes: DialogueNode[];
  mood: NpcMood;
}

/** Nodes reachable from start_id by following choices */
export function getReachableNodeIds(tree: DialogueTree): Set<number> {
  const reachable = new Set<number>();
  const queue = [tree.start_id];
  reachable.add(tree.start_id);

  while (queue.length > 0) {
    const id = queue.shift()!;
    const node = tree.nodes.find((n) => n.id === id);
    if (!node) continue;
    node.choices.forEach((c) => {
      if (c.next_id >= 0 && !reachable.has(c.next_id)) {
        reachable.add(c.next_id);
        queue.push(c.next_id);
      }
    });
  }
  return reachable;
}

/** Choice text that looks like a placeholder (e.g. [Topic], [Back]) - doesn't count as a real exit */
const PLACEHOLDER_CHOICE = /^\[[^\]]*\]$/;

/** True if no reachable node has any choice that ends the conversation (next_id === -1). Placeholders like [Topic] don't count. */
export function treeHasNoExit(tree: DialogueTree): boolean {
  if (tree.nodes.length === 0) return false;
  const reachable = getReachableNodeIds(tree);
  for (const id of reachable) {
    const node = tree.nodes.find((n) => n.id === id);
    if (!node) continue;
    const hasRealExit = node.choices.some(
      (c) => c.next_id === -1 && !PLACEHOLDER_CHOICE.test(c.text.trim())
    );
    if (hasRealExit) return false;
  }
  return true;
}

/**
 * Returns a copy of the tree with nodes sorted by id for stable JSON export.
 * Use this when exporting so node order is consistent regardless of
 * updates, removals, or start node changes.
 */
export function treeForExport(tree: DialogueTree): DialogueTree {
  return {
    ...tree,
    nodes: [...tree.nodes].sort((a, b) => a.id - b.id),
  };
}

export function createEmptyTree(): DialogueTree {
  return {
    start_id: 0,
    variables: {
      player_name: "Traveler",
      player_title: "Hero",
    },
    nodes: [],
    mood: "neutral",
  };
}

/** Parse and validate JSON into a DialogueTree. Throws on invalid data. */
export function parseTreeFromJson(json: string): DialogueTree {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("Invalid JSON");
  }
  if (!data || typeof data !== "object") {
    throw new Error("Invalid format");
  }
  const obj = data as Record<string, unknown>;
  const nodes = Array.isArray(obj.nodes) ? obj.nodes : [];
  const start_id = typeof obj.start_id === "number" ? obj.start_id : 0;
  const variables =
    obj.variables && typeof obj.variables === "object" && !Array.isArray(obj.variables)
      ? (obj.variables as Record<string, string>)
      : { player_name: "Traveler", player_title: "Hero" };
  const mood =
    obj.mood === "friendly" || obj.mood === "hostile" || obj.mood === "neutral"
      ? obj.mood
      : "neutral";

  const normalizedNodes: DialogueNode[] = nodes.map((n: unknown, i: number) => {
    if (!n || typeof n !== "object") {
      return {
        id: i,
        npc_name: "NPC",
        npc_line: "",
        choices: [{ text: "End conversation", next_id: -1 }],
      };
    }
    const node = n as Record<string, unknown>;
    const id = typeof node.id === "number" ? node.id : i;
    const npc_name = typeof node.npc_name === "string" ? node.npc_name : "NPC";
    const npc_line = typeof node.npc_line === "string" ? node.npc_line : "";
    const rawChoices = Array.isArray(node.choices) ? node.choices : [];
    const choices = rawChoices.map((c: unknown) => {
      if (!c || typeof c !== "object") {
        return { text: "End conversation", next_id: -1 };
      }
      const choice = c as Record<string, unknown>;
      return {
        text: typeof choice.text === "string" ? choice.text : "",
        next_id: typeof choice.next_id === "number" ? choice.next_id : -1,
      };
    });
    if (choices.length === 0) {
      choices.push({ text: "End conversation", next_id: -1 });
    }
    const result: DialogueNode = { id, npc_name, npc_line, choices };
    if (node.mood === "friendly" || node.mood === "hostile" || node.mood === "neutral") {
      result.mood = node.mood;
    }
    if (typeof node.flowId === "string") result.flowId = node.flowId;
    if (typeof node.flowNodeIndex === "number") result.flowNodeIndex = node.flowNodeIndex;
    return result;
  });

  const validStartId =
    normalizedNodes.some((n) => n.id === start_id) ? start_id : normalizedNodes[0]?.id ?? 0;

  return {
    start_id: validStartId,
    variables,
    nodes: normalizedNodes,
    mood,
  };
}
