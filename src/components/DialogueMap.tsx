import { useMemo, useState, useRef, useEffect } from "react";
import type { DialogueTree } from "../types/dialogue";

/**
 * Map layout dimensions are in SVG user units (viewBox space), not pixels.
 * The SVG viewBox is set from bounds derived from these values, and the SVG
 * element is scaled to its container (width: 100%, height: auto). So
 * on-screen pixel size = (container size) × (viewBox units / viewBox size).
 * Text uses unitless font-size so it scales with the graph.
 */
const NODE_WIDTH = 38;
const NODE_HEIGHT = 18;
const HORIZONTAL_GAP = 14;
const VERTICAL_GAP = 12;
const PADDING = 6;

interface PositionedNode {
  id: number;
  x: number;
  y: number;
  depth: number;
  col: number;
}

/** Incoming edge: which (source, choiceIndex) first reached this node during BFS */
interface Incoming {
  fromId: number;
  choiceIndex: number;
}

function computeLayout(tree: DialogueTree): PositionedNode[] {
  const nodes = tree.nodes;
  const startId = tree.start_id;

  if (nodes.length === 0) return [];

  // BFS from start: assign depth and record incoming edge (for flow ordering)
  const depthMap = new Map<number, number>();
  const incomingMap = new Map<number, Incoming>();
  const queue: number[] = [startId];
  depthMap.set(startId, 0);
  incomingMap.set(startId, { fromId: -1, choiceIndex: 0 });

  while (queue.length > 0) {
    const id = queue.shift()!;
    const node = nodes.find((n) => n.id === id);
    if (!node) continue;
    const d = depthMap.get(id)!;

    node.choices.forEach((choice, choiceIndex) => {
      if (choice.next_id >= 0 && !depthMap.has(choice.next_id)) {
        depthMap.set(choice.next_id, d + 1);
        incomingMap.set(choice.next_id, { fromId: id, choiceIndex });
        queue.push(choice.next_id);
      }
    });
  }

  // Unreachable nodes: put at maxDepth+1, no incoming
  const maxDepth = Math.max(...depthMap.values(), 0);
  nodes.forEach((n) => {
    if (!depthMap.has(n.id)) {
      depthMap.set(n.id, maxDepth + 1);
      incomingMap.set(n.id, { fromId: -1, choiceIndex: 0 });
    }
  });

  // Group by depth
  const byDepth = new Map<number, number[]>();
  nodes.forEach((n) => {
    const d = depthMap.get(n.id)!;
    if (!byDepth.has(d)) byDepth.set(d, []);
    byDepth.get(d)!.push(n.id);
  });

  // Order nodes at each depth by flow: sort by (incoming fromId, choiceIndex)
  // so that targets of the same source appear in choice order left-to-right
  const depths = [...byDepth.keys()].sort((a, b) => a - b);
  depths.forEach((depth) => {
    const ids = byDepth.get(depth)!;
    ids.sort((a, b) => {
      const incA = incomingMap.get(a)!;
      const incB = incomingMap.get(b)!;
      if (incA.fromId !== incB.fromId) return incA.fromId - incB.fromId;
      if (incA.choiceIndex !== incB.choiceIndex)
        return incA.choiceIndex - incB.choiceIndex;
      return a - b;
    });
  });

  const positioned: PositionedNode[] = [];
  depths.forEach((depth, depthIdx) => {
    const ids = byDepth.get(depth)!;
    const isSingleAtDepth = ids.length === 1;
    ids.forEach((id, colIdx) => {
      let col = colIdx;
      if (isSingleAtDepth) {
        const inc = incomingMap.get(id)!;
        if (inc.fromId >= 0) {
          const parent = positioned.find((p) => p.id === inc.fromId);
          if (parent != null) col = parent.col;
        }
      }
      positioned.push({
        id,
        depth,
        col,
        x: PADDING + col * (NODE_WIDTH + HORIZONTAL_GAP),
        y: PADDING + depthIdx * (NODE_HEIGHT + VERTICAL_GAP),
      });
    });
  });

  return positioned;
}

function getEdges(tree: DialogueTree, positioned: PositionedNode[]) {
  const posMap = new Map(
    positioned.map((p) => [
      p.id,
      { x: p.x + NODE_WIDTH / 2, y: p.y + NODE_HEIGHT },
    ])
  );
  const edges: { from: number; to: number; label?: string }[] = [];

  tree.nodes.forEach((node) => {
    const fromPos = posMap.get(node.id);
    if (!fromPos) return;

    node.choices.forEach((choice) => {
      if (choice.next_id >= 0) {
        const toPos = posMap.get(choice.next_id);
        if (toPos)
          edges.push({
            from: node.id,
            to: choice.next_id,
            label: choice.text,
          });
      }
    });
  });

  return edges;
}

interface DialogueMapProps {
  tree: DialogueTree;
  selectedNodeId: number | null;
  onSelectNode: (id: number) => void;
  onAddNode: () => void;
  onConnectToNode: (fromId: number, toId: number) => void;
  reachableNodeIds: Set<number>;
  mapName: string;
  onMapNameChange: (name: string) => void;
}

export function DialogueMap({
  tree,
  selectedNodeId,
  onSelectNode,
  onAddNode,
  onConnectToNode,
  reachableNodeIds,
  mapName,
  onMapNameChange,
}: DialogueMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [dragFromId, setDragFromId] = useState<number | null>(null);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(
    null
  );
  const { positioned, edges, viewBox, offsetX, offsetY } = useMemo(() => {
    const positioned = computeLayout(tree);
    const edges = getEdges(tree, positioned);

    let maxX = PADDING;
    let maxY = PADDING;
    positioned.forEach((p) => {
      maxX = Math.max(maxX, p.x + NODE_WIDTH);
      maxY = Math.max(maxY, p.y + NODE_HEIGHT);
    });

    const contentWidth = maxX + PADDING;
    const contentHeight = maxY + PADDING;
    const minViewBoxWidth = 420;
    const minViewBoxHeight = 320;
    const viewBoxWidth = Math.max(contentWidth, minViewBoxWidth);
    const viewBoxHeight = Math.max(contentHeight, minViewBoxHeight);

    return {
      positioned,
      edges,
      viewBox: { width: viewBoxWidth, height: viewBoxHeight },
      offsetX: 0,
      offsetY: 0,
    };
  }, [tree]);

  const nodeMap = new Map(tree.nodes.map((n) => [n.id, n]));

  // Convert screen coords to SVG user space
  const clientToSvg = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  useEffect(() => {
    if (dragFromId === null) return;

    const handleMouseMove = (e: MouseEvent) => {
      const pt = clientToSvg(e.clientX, e.clientY);
      if (pt) setDragPoint({ x: pt.x, y: pt.y });
    };

    const handleMouseUp = (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const nodeG = el?.closest(".map-node-group");
      const dataId = nodeG?.getAttribute("data-node-id");
      const targetId = dataId != null ? parseInt(dataId, 10) : null;
      if (
        targetId != null &&
        targetId !== dragFromId &&
        !Number.isNaN(targetId)
      ) {
        onConnectToNode(dragFromId, targetId);
      }
      setDragFromId(null);
      setDragPoint(null);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragFromId, onConnectToNode]);

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: number) => {
    e.preventDefault();
    setDragFromId(nodeId);
    const pt = clientToSvg(e.clientX, e.clientY);
    if (pt) setDragPoint({ x: pt.x, y: pt.y });
  };

  const dragSourcePos =
    dragFromId != null
      ? (() => {
          const p = positioned.find((x) => x.id === dragFromId);
          return p
            ? {
                x: p.x + offsetX + NODE_WIDTH / 2,
                y: p.y + offsetY + NODE_HEIGHT,
              }
            : null;
        })()
      : null;

  return (
    <section className="dialogue-map">
      <div className="map-title-row">
        {isEditingTitle ? (
          <input
            ref={titleInputRef}
            type="text"
            className="map-title-input"
            value={mapName}
            onChange={(e) => onMapNameChange(e.target.value)}
            onBlur={() => setIsEditingTitle(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              }
            }}
            placeholder="Map name (used for export filename)"
          />
        ) : (
          <h3
            className="map-title map-title-editable"
            onClick={() => setIsEditingTitle(true)}
            title="Click to rename"
          >
            {mapName.trim() || "Map"}
          </h3>
        )}
        <span className="map-drag-hint">Drag from a node to another to connect</span>
      </div>
        <div className="map-container">
        <svg
          ref={svgRef}
          className="map-svg"
          viewBox={`0 0 ${viewBox.width} ${viewBox.height}`}
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Invisible background for double-click to add node */}
          <rect
            className="map-background"
            width={viewBox.width}
            height={viewBox.height}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onAddNode();
            }}
          />
          <defs>
            <marker
              id="arrowhead"
              markerWidth="6"
              markerHeight="5"
              refX="5"
              refY="2.5"
              orient="auto"
            >
              <polygon points="0 0, 6 2.5, 0 5" fill="#64748b" />
            </marker>
          </defs>

          {/* Drag preview line */}
          {dragFromId != null &&
            dragSourcePos != null &&
            dragPoint != null && (
              <path
                d={`M ${dragSourcePos.x} ${dragSourcePos.y} L ${dragPoint.x} ${dragPoint.y}`}
                fill="none"
                stroke="var(--accent, #38bdf8)"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                className="map-drag-preview"
              />
            )}

          {/* Edges - draw behind nodes for visibility */}
          <g className="map-edges">
            {edges.map((e, i) => {
              const from = positioned.find((p) => p.id === e.from)!;
              const to = positioned.find((p) => p.id === e.to)!;
              const x1 = from.x + offsetX + NODE_WIDTH / 2;
              const y1 = from.y + offsetY + NODE_HEIGHT;
              const x2 = to.x + offsetX + NODE_WIDTH / 2;
              const y2 = to.y + offsetY;
              const midY = (y1 + y2) / 2;
              const path = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
              return (
                <path
                  key={`${e.from}-${e.to}-${i}`}
                  d={path}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  markerEnd="url(#arrowhead)"
                />
              );
            })}
          </g>

          {/* Empty state hint */}
          {tree.nodes.length === 0 && (
            <text
              x={viewBox.width / 2}
              y={viewBox.height / 2}
              textAnchor="middle"
              className="map-empty-hint"
            >
              Double-click to add a node
            </text>
          )}

          {/* Nodes */}
          <g className="nodes">
            {positioned.map((p) => {
              const node = nodeMap.get(p.id)!;
              const isStart = tree.start_id === p.id;
              const isSelected = selectedNodeId === p.id;
              const isUnreachable = !reachableNodeIds.has(p.id);
              const selectedNode =
                selectedNodeId != null
                  ? tree.nodes.find((n) => n.id === selectedNodeId)
                  : null;
              const isLinkedFromSelected =
                selectedNode != null &&
                selectedNodeId !== p.id &&
                selectedNode.choices.some((c) => c.next_id === p.id);
              const preview =
                node.npc_line.length > 8
                  ? node.npc_line.slice(0, 8) + "…"
                  : node.npc_line;

              return (
                <g
                  key={p.id}
                  transform={`translate(${p.x + offsetX}, ${p.y + offsetY})`}
                  data-node-id={p.id}
                  onClick={() => onSelectNode(p.id)}
                  onMouseDown={(e) => handleNodeMouseDown(e, p.id)}
                  onDoubleClick={(e) => e.stopPropagation()}
                  className="map-node-group"
                >
                  {isUnreachable && (
                    <title>Unreachable from start node</title>
                  )}
                  <rect
                    className={`map-node ${isSelected ? "selected" : ""} ${
                      isStart ? "start" : ""
                    } ${isUnreachable ? "unreachable" : ""} ${
                      isLinkedFromSelected ? "linked-from-selected" : ""
                    }`}
                    width={NODE_WIDTH}
                    height={NODE_HEIGHT}
                    rx="2"
                    ry="2"
                  />
                  <text
                    className="map-node-id"
                    x={NODE_WIDTH / 2}
                    y={6}
                    textAnchor="middle"
                    fontSize={5}
                  >
                    {p.id}
                    {isStart ? "●" : ""}
                    {isUnreachable ? " ⚠" : ""}
                  </text>
                  <text
                    className="map-node-preview"
                    x={NODE_WIDTH / 2}
                    y={14}
                    textAnchor="middle"
                    fontSize={5}
                  >
                    {preview}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </section>
  );
}
