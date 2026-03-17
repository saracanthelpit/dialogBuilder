export function InstructionsPage({ onBack }: { onBack: () => void }) {
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.userAgent);

  return (
    <div className="instructions-page">
      <div className="instructions-content">
        <h2>How to use Dialogue Studio</h2>
        <p>
          Create and edit dialogue trees for Godot. Add nodes, connect them with choices, set genre and mood,
          then export as JSON for use in your game.
        </p>

        <h3>Getting started</h3>
        <ul>
          <li><strong>Add nodes</strong> — Use the category flows (Greetings, Quest, etc.) or double-click the map. With a node selected, press <kbd>N</kbd> to add and link a new node.</li>
          <li><strong>Connect nodes</strong> — Drag from a node to another to create a choice, or use the node editor to add choices.</li>
          <li><strong>Edit content</strong> — Select a node and edit the NPC name and dialogue line. Use the standard content dropdowns for genre-specific lines.</li>
          <li><strong>Export</strong> — Download JSON or copy to clipboard. Use &quot;Open in Dialog Tester&quot; to preview.</li>
        </ul>

        <h3>Keyboard shortcuts</h3>
        <p>When the map or editor is focused (and not typing in a text field):</p>
        <table className="shortcuts-table">
          <thead>
            <tr>
              <th>Key</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><kbd>N</kbd></td>
              <td>Add a new node. If a node is selected, adds a new node and links it with a choice from the selected node.</td>
            </tr>
            <tr>
              <td><kbd>Delete</kbd> / <kbd>Backspace</kbd></td>
              <td>Remove the selected node (when more than one exists).</td>
            </tr>
            <tr>
              <td><kbd>Escape</kbd></td>
              <td>Deselect the current node.</td>
            </tr>
            <tr>
              <td><kbd>{isMac ? "⌘Z" : "Ctrl+Z"}</kbd></td>
              <td>Undo the last node deletion.</td>
            </tr>
          </tbody>
        </table>

        <h3>Using in Godot</h3>
        <p>Once you download your dialogue as JSON:</p>
        <ol>
          <li><strong>Put the file in your Godot project</strong> — For example, in a <code>dialogue</code> folder inside your project.</li>
          <li><strong>Load it in Godot</strong> — Use <code>FileAccess</code> or <code>load</code> to read the JSON when your NPC talks.</li>
          <li><strong>Show the current node</strong> — Display the <code>npc_line</code> and the choice texts. When the player picks a choice, use <code>next_id</code> to go to the next node (or end the conversation when it&apos;s -1).</li>
          <li><strong>Replace variables</strong> — If your dialogue has <code>{"{player_name}"}</code> or <code>{"{player_title}"}</code>, swap them with your real player data before showing the text.</li>
        </ol>

        <h3>Other features</h3>
        <ul>
          <li><strong>Auto-save</strong> — Your work is saved to this browser. If you close the tab by accident, reopen to restore.</li>
          <li><strong>New tree</strong> — Use the sidebar button to start fresh and clear saved data.</li>
          <li><strong>Import / Export</strong> — Load JSON from a file or save your dialogue tree for use in Godot.</li>
        </ul>

        <button type="button" onClick={onBack} className="secondary-btn">
          ← Back to editor
        </button>
      </div>
    </div>
  );
}
