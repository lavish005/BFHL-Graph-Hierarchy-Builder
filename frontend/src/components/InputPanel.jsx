/**
 * InputPanel.jsx
 * Left panel with textarea input and submit button.
 */

import React from "react";

const PLACEHOLDER = `A->B
A->C
B->D
C->E
D->F`;

const EXAMPLES = [
  { label: "Simple Tree", data: "A->B\nA->C\nB->D" },
  { label: "Cycle", data: "A->B\nB->C\nC->A" },
  { label: "Multi Trees", data: "A->B\nA->C\nD->E\nD->F" },
  { label: "Mixed", data: "A->B\nB->C\nC->A\nD->E\nhello\n1->2\nA->B" },
];

export default function InputPanel({ value, onChange, onSubmit, loading }) {
  function handleExample(data) {
    onChange(data);
  }

  return (
    <div className="glass-card input-section">
      {/* Header */}
      <div className="section-label">
        <span className="section-label-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </span>
        Graph Edge Input
      </div>

      {/* Quick examples */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            onClick={() => handleExample(ex.data)}
            style={{
              padding: "4px 12px",
              borderRadius: "6px",
              border: "1px solid var(--border-subtle)",
              background: "rgba(255,255,255,0.04)",
              color: "var(--text-secondary)",
              fontSize: "12px",
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.15s ease",
              fontFamily: "var(--font-sans)",
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = "rgba(99,179,237,0.4)";
              e.target.style.color = "var(--accent-blue)";
              e.target.style.background = "rgba(99,179,237,0.08)";
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = "var(--border-subtle)";
              e.target.style.color = "var(--text-secondary)";
              e.target.style.background = "rgba(255,255,255,0.04)";
            }}
          >
            {ex.label}
          </button>
        ))}
      </div>

      <textarea
        id="edge-input"
        className="edge-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={PLACEHOLDER}
        spellCheck={false}
        aria-label="Graph edge input — one edge per line, format X->Y"
      />

      <div className="textarea-hint">
        One edge per line • Format: <strong>X-&gt;Y</strong> where X and Y are single uppercase letters
      </div>

      <button
        id="submit-btn"
        className="submit-btn"
        onClick={onSubmit}
        disabled={loading || !value.trim()}
        aria-busy={loading}
      >
        {loading ? (
          <>
            <div className="spinner" />
            <span>Processing…</span>
          </>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
            </svg>
            <span>Build Hierarchy</span>
          </>
        )}
      </button>
    </div>
  );
}
