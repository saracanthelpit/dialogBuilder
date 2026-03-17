import { treeForExport, treeHasNoExit, type DialogueTree } from "../types/dialogue";

interface ExportPanelProps {
  tree: DialogueTree;
  filenameForExport?: string;
}

export function ExportPanel({ tree, filenameForExport }: ExportPanelProps) {
  const exportJson = () => {
    const json = JSON.stringify(treeForExport(tree), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filenameForExport && filenameForExport.trim() ? filenameForExport : `dialogue-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    const json = JSON.stringify(treeForExport(tree), null, 2);
    await navigator.clipboard.writeText(json);
  };

  const openInTester = () => {
    exportJson();
    window.open("https://merry-banoffee-edcf02.netlify.app/", "_blank", "noopener,noreferrer");
  };

  const hasNoExit = treeHasNoExit(tree);

  return (
    <section className="export-panel">
      <h2>Export</h2>
      {hasNoExit && (
        <p className="export-panel-warning" role="alert">
          ⚠ Dialogue has no exit — no reachable node offers a way to end the conversation.
        </p>
      )}
      <p className="help">Download or Copy the Dialog Tree. Test it in our Dialog Tester.</p>
      <div className="export-actions">
        <button type="button" onClick={exportJson} className="primary-btn">
          Download JSON
        </button>
        <button type="button" onClick={copyToClipboard} className="secondary-btn">
          Copy to clipboard
        </button>
        <button type="button" onClick={openInTester} className="secondary-btn">
          Open Dialog Tester
        </button>
      </div>
    </section>
  );
}
