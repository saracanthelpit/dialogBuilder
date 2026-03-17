
interface VariablesEditorProps {
  variables: Record<string, string>;
  onChange: (variables: Record<string, string>) => void;
}

export function VariablesEditor({ variables, onChange }: VariablesEditorProps) {
  const entries = Object.entries(variables);

  const updateKey = (oldKey: string, newKey: string, value: string) => {
    const next = { ...variables };
    delete next[oldKey];
    next[newKey] = value;
    onChange(next);
  };

  const updateValue = (key: string, value: string) => {
    onChange({ ...variables, [key]: value });
  };

  const addVariable = () => {
    const name = `new_var_${Date.now()}`;
    onChange({ ...variables, [name]: "" });
  };

  const removeVariable = (key: string) => {
    const next = { ...variables };
    delete next[key];
    onChange(next);
  };

  return (
    <section className="variables-editor">
      <header>
        <h2>Variables</h2>
        <p className="help">Use {"{variable_name}"} in dialogue lines for substitution</p>
      </header>
      <ul className="variable-list">
        {entries.map(([key, value]) => (
          <li key={key} className="variable-row">
            <input
              type="text"
              value={key}
              onChange={(e) => updateKey(key, e.target.value.trim() || key, value)}
              placeholder="key"
              className="key-input"
            />
            <span className="equals">→</span>
            <input
              type="text"
              value={value}
              onChange={(e) => updateValue(key, e.target.value)}
              placeholder="value"
              className="value-input"
            />
            <button
              type="button"
              onClick={() => removeVariable(key)}
              className="remove-btn"
              title="Remove variable"
              aria-label="Remove variable"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={addVariable} className="add-btn">
        + Add variable
      </button>
    </section>
  );
}
