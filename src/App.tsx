import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
  createEmptyTree,
  getReachableNodeIds,
  treeHasNoExit,
  parseTreeFromJson,
  type DialogueTree,
  type DialogueNode,
} from "./types/dialogue";

const STORAGE_KEY = "dialogue-studio-unsaved";
const MAP_NAME_KEY = "dialogue-studio-map-name";

function loadFromStorage(): { tree: DialogueTree; mapName: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const tree = parseTreeFromJson(raw);
    const mapName = localStorage.getItem(MAP_NAME_KEY) ?? "";
    return { tree, mapName };
  } catch {
    return null;
  }
}

function saveToStorage(tree: DialogueTree, mapName: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
    localStorage.setItem(MAP_NAME_KEY, mapName);
  } catch {
    // ignore quota / privacy errors
  }
}

function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(MAP_NAME_KEY);
  } catch {
    // ignore
  }
}

function sanitizeFilename(name: string): string {
  const base = name.trim().replace(/[^\w\s.-]/g, "").replace(/\s+/g, "-") || "dialogue";
  return base.endsWith(".json") ? base : `${base}.json`;
}
import { VariablesEditor } from "./components/VariablesEditor";
import { GenreSelector } from "./components/GenreSelector";
import { MoodSelector } from "./components/MoodSelector";
import { CategoryPanel } from "./components/CategoryPanel";
import { NodeList } from "./components/NodeList";
import { NodeEditor } from "./components/NodeEditor";
import { DialogueMap } from "./components/DialogueMap";
import { ImportPanel } from "./components/ImportPanel";
import { ExportPanel } from "./components/ExportPanel";
import { InstructionsPage } from "./components/InstructionsPage";
import "./App.css";

function App() {
  const [tree, setTree] = useState<DialogueTree>(createEmptyTree);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [npcName, setNpcName] = useState("NPC");
  const [genreId, setGenreId] = useState("fantasy");
  const [showRestorePrompt, setShowRestorePrompt] = useState<{ tree: DialogueTree; mapName: string } | null>(null);
  const [mapName, setMapName] = useState("");
  const [showUndoToast, setShowUndoToast] = useState(false);
  const [view, setView] = useState<"editor" | "instructions">("editor");
  const undoDeleteRef = useRef<{ tree: DialogueTree; selectedId: number | null } | null>(null);

  // On mount: check for unsaved session
  useEffect(() => {
    const saved = loadFromStorage();
    if (saved && saved.tree.nodes.length > 0) {
      setShowRestorePrompt(saved);
    }
  }, []);

  // Persist tree and map name to localStorage on every change (only after restore prompt is dismissed)
  useEffect(() => {
    if (showRestorePrompt !== null) return; // waiting for user choice
    saveToStorage(tree, mapName);
  }, [tree, mapName, showRestorePrompt]);

  // Auto-dismiss undo toast
  useEffect(() => {
    if (!showUndoToast) return;
    const t = setTimeout(() => setShowUndoToast(false), 4000);
    return () => clearTimeout(t);
  }, [showUndoToast]);

  const handleRestore = useCallback(() => {
    if (showRestorePrompt) {
      setTree(showRestorePrompt.tree);
      setMapName(showRestorePrompt.mapName);
      setSelectedNodeId(showRestorePrompt.tree.nodes[0]?.id ?? null);
    }
    setShowRestorePrompt(null);
  }, [showRestorePrompt]);

  const handleDiscard = useCallback(() => {
    clearStorage();
    setShowRestorePrompt(null);
  }, []);

  const handleNewTree = useCallback(() => {
    if (tree.nodes.length > 0 && !confirm("Start fresh? Your current tree and saved session will be cleared.")) return;
    setTree(createEmptyTree);
    setSelectedNodeId(null);
    setMapName("");
    clearStorage();
    undoDeleteRef.current = null;
    setShowUndoToast(false);
  }, [tree.nodes.length]);

  const updateVariables = useCallback((variables: Record<string, string>) => {
    setTree((prev) => ({ ...prev, variables }));
  }, []);

  const updateMood = useCallback(
    (mood: DialogueTree["mood"]) => {
      setTree((prev) => ({ ...prev, mood }));
    },
    []
  );

  const updateNode = useCallback((node: DialogueNode) => {
    setTree((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === node.id ? node : n)),
    }));
  }, []);

  const addNode = useCallback(() => {
    const maxId = Math.max(...tree.nodes.map((n) => n.id), -1);
    const newId = maxId + 1;
    const newNode: DialogueNode = {
      id: newId,
      npc_name: "NPC Name",
      npc_line: "New dialogue line.",
      choices: [{ text: "End conversation", next_id: -1 }],
    };
    setTree((prev) => {
      const isFirst = prev.nodes.length === 0;
      return {
        ...prev,
        nodes: [...prev.nodes, newNode],
        start_id: isFirst ? newId : prev.start_id,
      };
    });
    setSelectedNodeId(newId);
  }, [tree.nodes]);

  const removeNode = useCallback((id: number) => {
    if (tree.nodes.length <= 1) return;
    undoDeleteRef.current = { tree: JSON.parse(JSON.stringify(tree)), selectedId: selectedNodeId };
    setShowUndoToast(true);
    setTree((prev) => {
      const remaining = prev.nodes.filter((n) => n.id !== id);
      const idMap = new Map<number, number>();
      remaining.forEach((n, i) => idMap.set(n.id, i));

      const nodes = remaining.map((n, i) => ({
        ...n,
        id: i,
        choices: n.choices.map((c) => ({
          ...c,
          next_id: c.next_id === id ? -1 : (idMap.get(c.next_id) ?? -1),
        })),
      }));

      const startId =
        prev.start_id === id ? 0 : (idMap.get(prev.start_id) ?? 0);

      setSelectedNodeId((sel) =>
        sel === null || sel === id ? null : (idMap.get(sel) ?? null)
      );
      return { ...prev, nodes, start_id: startId };
    });
  }, [tree.nodes]);

  const addFlowFromCategory = useCallback(
    (flow: { nodes: DialogueNode[] }) => {
      const baseId = Math.max(...tree.nodes.map((n) => n.id), -1) + 1;
      const idMap = new Map(
        flow.nodes.map((n, i) => [n.id, baseId + i])
      );
      const newNodes: DialogueNode[] = flow.nodes.map((n, i) => ({
        ...n,
        id: baseId + i,
        choices: n.choices.map((c) => ({
          ...c,
          next_id: c.next_id === -1 ? -1 : idMap.get(c.next_id) ?? -1,
        })),
      }));
      setTree((prev) => {
        const isFirst = prev.nodes.length === 0;
        return {
          ...prev,
          nodes: [...prev.nodes, ...newNodes],
          start_id: isFirst ? baseId : prev.start_id,
        };
      });
      setSelectedNodeId(baseId);
    },
    [tree.nodes]
  );

  const importTree = useCallback((tree: DialogueTree) => {
    setTree(tree);
    setSelectedNodeId(tree.nodes[0]?.id ?? null);
  }, []);

  const setStartId = useCallback((startId: number) => {
    setTree((prev) => ({ ...prev, start_id: startId }));
  }, []);

  const addChoiceToNode = useCallback((fromId: number, toId: number) => {
    setTree((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === fromId
          ? {
              ...n,
              choices: [
                ...n.choices,
                { text: "New choice", next_id: toId },
              ],
            }
          : n
      ),
    }));
  }, []);

  const addNodeAndLinkToChoice = useCallback(
    (fromNodeId: number, choiceIndex: number) => {
      const nextId =
        tree.nodes.length === 0
          ? 0
          : Math.max(...tree.nodes.map((n) => n.id), -1) + 1;
      setTree((prev) => {
        const newId =
          prev.nodes.length === 0
            ? 0
            : Math.max(...prev.nodes.map((n) => n.id), -1) + 1;
        const newNode: DialogueNode = {
          id: newId,
          npc_name: "NPC Name",
          npc_line: "New dialogue line.",
          choices: [{ text: "End conversation", next_id: -1 }],
        };
        const newNodes = [...prev.nodes, newNode];
        const isFirst = prev.nodes.length === 0;
        const updatedNodes = newNodes.map((n) =>
          n.id === fromNodeId
            ? {
                ...n,
                choices: n.choices.map((c, i) =>
                  i === choiceIndex ? { ...c, next_id: newId } : c
                ),
              }
            : n
        );
        return {
          ...prev,
          nodes: updatedNodes,
          start_id: isFirst ? newId : prev.start_id,
        };
      });
      setSelectedNodeId(nextId);
    },
    [tree.nodes]
  );

  const addNodeLinkedFromSelected = useCallback(() => {
    if (selectedNodeId === null) {
      addNode();
      return;
    }
    const fromId = selectedNodeId;
    const nextId = tree.nodes.length === 0 ? 0 : Math.max(...tree.nodes.map((n) => n.id), -1) + 1;
    setTree((prev) => {
      const newId = prev.nodes.length === 0 ? 0 : Math.max(...prev.nodes.map((n) => n.id), -1) + 1;
      const newNode: DialogueNode = {
        id: newId,
        npc_name: "NPC Name",
        npc_line: "New dialogue line.",
        choices: [{ text: "End conversation", next_id: -1 }],
      };
      const newNodes = [...prev.nodes, newNode];
      const isFirst = prev.nodes.length === 0;
      const updatedNodes = newNodes.map((n) =>
        n.id === fromId
          ? { ...n, choices: [...n.choices, { text: "New choice", next_id: newId }] }
          : n
      );
      return { ...prev, nodes: updatedNodes, start_id: isFirst ? newId : prev.start_id };
    });
    setSelectedNodeId(nextId);
  }, [selectedNodeId, tree.nodes]);

  // Keyboard shortcuts: Ctrl+Z undo, N add node, Delete/Backspace remove, Escape deselect
  useEffect(() => {
    const isTyping = () => {
      const el = document.activeElement;
      if (!el) return true;
      const tag = (el as HTMLElement).tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el as HTMLElement).isContentEditable;
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        const saved = undoDeleteRef.current;
        if (saved) {
          e.preventDefault();
          setTree(saved.tree);
          setSelectedNodeId(saved.selectedId);
          undoDeleteRef.current = null;
          setShowUndoToast(false);
        }
        return;
      }
      if (isTyping()) return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        addNodeLinkedFromSelected();
        return;
      }
      if (e.key === "Backspace" || e.key === "Delete") {
        if (selectedNodeId !== null && tree.nodes.length > 1) {
          e.preventDefault();
          removeNode(selectedNodeId);
        }
        return;
      }
      if (e.key === "Escape") {
        if (selectedNodeId !== null) {
          e.preventDefault();
          setSelectedNodeId(null);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [addNodeLinkedFromSelected, selectedNodeId, tree.nodes.length, removeNode]);

  const selectedNode = tree.nodes.find((n) => n.id === selectedNodeId);
  const nodeIds = tree.nodes.map((n) => n.id);
  const reachableNodeIds = useMemo(
    () => getReachableNodeIds(tree),
    [tree]
  );
  const hasNoExit = useMemo(() => treeHasNoExit(tree), [tree]);

  return (
    <div className="app">
      {showRestorePrompt && (
        <div className="restore-overlay" role="dialog" aria-modal="true" aria-labelledby="restore-title">
          <div className="restore-modal">
            <h2 id="restore-title">Restore unsaved session?</h2>
            <p>You have unsaved changes from a previous session.</p>
            <div className="restore-actions">
              <button type="button" onClick={handleRestore} className="primary-btn">
                Restore
              </button>
              <button type="button" onClick={handleDiscard} className="secondary-btn">
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
      {showUndoToast && (
        <div className="undo-toast" role="status">
          Node deleted. <kbd>{typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent) ? "⌘Z" : "Ctrl+Z"}</kbd> to undo
        </div>
      )}
      <header className="app-header">
        <div className="header-content">
          <div>
            <h1>Dialogue Studio</h1>
            <p className="tagline">Create and export dialogue trees for Godot</p>
          </div>
          <nav className="header-nav">
            {view === "editor" ? (
              <button type="button" onClick={() => setView("instructions")} className="header-link">
                Instructions
              </button>
            ) : (
              <button type="button" onClick={() => setView("editor")} className="header-link">
                ← Back to editor
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="app-main">
        {view === "instructions" ? (
          <InstructionsPage onBack={() => setView("editor")} />
        ) : (
        <>
        <aside className="sidebar">
          <div className="npc-name-field">
            <label>Default NPC name</label>
            <input
              type="text"
              value={npcName}
              onChange={(e) => setNpcName(e.target.value)}
              placeholder="e.g. Merchant, Guard"
            />
          </div>
          <GenreSelector value={genreId} onChange={setGenreId} />
          <MoodSelector
            value={tree.mood ?? "neutral"}
            onChange={updateMood}
          />
          <CategoryPanel
            npcName={npcName}
            genreId={genreId}
            moodId={tree.mood ?? "neutral"}
            onAddFlow={addFlowFromCategory}
          />
          <VariablesEditor variables={tree.variables} onChange={updateVariables} />
          <NodeList
            nodes={tree.nodes}
            selectedId={selectedNodeId}
            onSelect={setSelectedNodeId}
            startId={tree.start_id}
            onAddNode={addNode}
            reachableNodeIds={reachableNodeIds}
          />
          {tree.nodes.length > 0 && (
            <div className="start-node-field">
              <label>Start node</label>
              <select
                value={tree.start_id}
                onChange={(e) => setStartId(Number(e.target.value))}
              >
                {tree.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    Node {n.id}: {n.npc_name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <section className="project-actions">
            <button
              type="button"
              onClick={handleNewTree}
              className="secondary-btn new-tree-btn"
              title="Clear current tree and start fresh"
            >
              New tree
            </button>
          </section>
          <ImportPanel onImport={importTree} onMapNameFromFile={setMapName} />
          <ExportPanel tree={tree} mapName={mapName} filenameForExport={sanitizeFilename(mapName)} />
        </aside>

        <section className="editor-pane" tabIndex={0} title="Map and editor — N: add node, Delete: remove, Esc: deselect">
          {hasNoExit && (
            <div className="app-warning-banner" role="alert">
              <span className="app-warning-icon">⚠</span>
              <span>Dialogue has no exit — no reachable node offers "End conversation". Players may get stuck.</span>
            </div>
          )}
          <DialogueMap
            tree={tree}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onAddNode={addNode}
            onConnectToNode={addChoiceToNode}
            reachableNodeIds={reachableNodeIds}
            mapName={mapName}
            onMapNameChange={setMapName}
          />
          {selectedNode ? (
            <>
              <NodeEditor
                node={selectedNode}
                nodeIds={nodeIds}
                genreId={genreId}
                moodId={(tree.mood ?? "neutral") as "neutral" | "friendly" | "hostile"}
                onChange={updateNode}
                isStartNode={tree.start_id === selectedNode.id}
                isUnreachable={!reachableNodeIds.has(selectedNode.id)}
                onAddNodeForChoice={(choiceIndex) =>
                  addNodeAndLinkToChoice(selectedNode.id, choiceIndex)
                }
                onRemoveNode={() => removeNode(selectedNode.id)}
                showRemoveButton={tree.nodes.length > 1}
              />
            </>
          ) : (
            <div className="empty-state">
              <p>
                {tree.nodes.length === 0
                  ? "Double-click the map or add a flow from a category to create your first node. It will be the start node."
                  : "Select a node from the list or add a new one."}
              </p>
            </div>
          )}
        </section>
        </>
        )}
      </main>
    </div>
  );
}

export default App;
