/**
 * HierarchyCard.jsx
 * Displays a single hierarchy item (tree or cycle).
 * Collapsible with tree visualization and raw JSON.
 */

import React, { useState } from "react";
import TreeViewer from "./TreeViewer";

const TREE_COLORS = [
  { dot: "#63b3ed", glow: "rgba(99,179,237,0.3)" },
  { dot: "#b794f4", glow: "rgba(183,148,244,0.3)" },
  { dot: "#68d391", glow: "rgba(104,211,145,0.3)" },
  { dot: "#f6ad55", glow: "rgba(246,173,85,0.3)" },
  { dot: "#76e4f7", glow: "rgba(118,228,247,0.3)" },
];

function JsonBlock({ data }) {
  const json = JSON.stringify(data, null, 2);
  // Simple syntax highlighting
  const highlighted = json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span class="json-key">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span class="json-string">"$1"</span>')
    .replace(/: (\d+)/g, ': <span class="json-number">$1</span>')
    .replace(/: (true|false)/g, ': <span class="json-bool">$1</span>');

  return (
    <div className="json-tree">
      <pre dangerouslySetInnerHTML={{ __html: highlighted }} />
    </div>
  );
}

export default function HierarchyCard({ hierarchy, index }) {
  const [expanded, setExpanded] = useState(index === 0);
  const [viewMode, setViewMode] = useState("tree"); // "tree" | "json"

  const isCycle = hierarchy.has_cycle === true;
  const color = TREE_COLORS[index % TREE_COLORS.length];

  return (
    <div className="hierarchy-item">
      {/* ── Header ── */}
      <div
        className={`hierarchy-item-header ${expanded ? "expanded" : ""}`}
        onClick={() => setExpanded((v) => !v)}
        role="button"
        aria-expanded={expanded}
      >
        <div className="hierarchy-root">
          <span
            className="root-dot"
            style={{
              background: color.dot,
              boxShadow: expanded ? `0 0 8px ${color.glow}` : "none",
              transition: "box-shadow 0.2s ease",
            }}
          />
          <div>
            <div className="root-label">Root Node</div>
            <div className="root-name" style={{ color: color.dot }}>
              {hierarchy.root}
            </div>
          </div>
        </div>

        <div className="hierarchy-meta">
          {isCycle ? (
            <span className="cycle-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Cycle
            </span>
          ) : (
            <span className="depth-chip">Depth {hierarchy.depth}</span>
          )}

          <svg
            className={`chevron ${expanded ? "open" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </div>

      {/* ── Body ── */}
      {expanded && (
        <div className="hierarchy-body">
          {isCycle ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "16px",
                background: "rgba(246,173,85,0.06)",
                border: "1px solid rgba(246,173,85,0.15)",
                borderRadius: "8px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f6ad55" strokeWidth="2">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <div>
                <div style={{ fontWeight: 600, color: "#f6ad55", fontSize: "14px" }}>
                  Cycle Detected
                </div>
                <div style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: 2 }}>
                  Root: <code style={{ color: "#f6ad55" }}>{hierarchy.root}</code> — This group
                  forms a circular dependency.
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* View mode toggle */}
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {["tree", "json"].map((mode) => (
                  <button
                    key={mode}
                    onClick={(e) => { e.stopPropagation(); setViewMode(mode); }}
                    style={{
                      padding: "5px 14px",
                      borderRadius: "6px",
                      border: "1px solid",
                      borderColor: viewMode === mode ? color.dot : "var(--border-subtle)",
                      background: viewMode === mode ? `${color.dot}15` : "transparent",
                      color: viewMode === mode ? color.dot : "var(--text-muted)",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {mode === "tree" ? "🌲 Visual" : "{ } JSON"}
                  </button>
                ))}
              </div>

              {viewMode === "tree" ? (
                <div
                  style={{
                    background: "rgba(0,0,0,0.2)",
                    borderRadius: "8px",
                    padding: "16px",
                  }}
                >
                  <TreeViewer treeObj={hierarchy.tree} />
                </div>
              ) : (
                <JsonBlock data={hierarchy.tree} />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
