/**
 * ResultsPanel.jsx
 * Renders all response sections: identity, summary, hierarchies, invalid, duplicates.
 */

import React from "react";
import IdentityCard from "./IdentityCard";
import SummaryCard from "./SummaryCard";
import HierarchyCard from "./HierarchyCard";
import TagsCard from "./TagsCard";

export default function ResultsPanel({ result }) {
  if (!result) {
    return (
      <div className="glass-card">
        <div className="welcome-state">
          <div className="welcome-icon">🌐</div>
          <h3>Ready to Analyze</h3>
          <p>
            Enter directed graph edges on the left, then click{" "}
            <strong>Build Hierarchy</strong> to visualize trees and detect cycles.
          </p>
        </div>
      </div>
    );
  }

  const { hierarchies = [], invalid_entries = [], duplicate_edges = [], summary = {} } = result;
  const treeCount  = hierarchies.filter((h) => !h.has_cycle).length;
  const cycleCount = hierarchies.filter((h) =>  h.has_cycle).length;

  return (
    <div className="results-grid">
      {/* Identity */}
      <IdentityCard data={result} />

      {/* Summary */}
      <SummaryCard summary={summary} />

      {/* Hierarchies */}
      <div className="glass-card">
        <div className="section-header">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="2">
            <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18" />
          </svg>
          <h2>Hierarchies</h2>
          <span className="section-badge badge-purple">{hierarchies.length}</span>
          {treeCount > 0 && (
            <span className="section-badge badge-green" style={{ marginLeft: 4 }}>
              {treeCount} tree{treeCount !== 1 ? "s" : ""}
            </span>
          )}
          {cycleCount > 0 && (
            <span className="section-badge badge-orange" style={{ marginLeft: 4 }}>
              {cycleCount} cycle{cycleCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {hierarchies.length === 0 ? (
          <div className="empty-state" style={{ padding: "20px 0" }}>
            <div className="empty-state-icon">🕳️</div>
            <p>No valid graph structure to display.</p>
          </div>
        ) : (
          <div className="hierarchies-list">
            {hierarchies.map((h, i) => (
              <HierarchyCard key={`${h.root}-${i}`} hierarchy={h} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Two columns: invalid + duplicates */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <TagsCard
          title="Invalid Entries"
          items={invalid_entries}
          badgeClass="badge-red"
          tagClass="tag-invalid"
          emptyMessage="All entries are valid"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="m15 9-6 6" /><path d="m9 9 6 6" />
            </svg>
          }
        />
        <TagsCard
          title="Duplicate Edges"
          items={duplicate_edges}
          badgeClass="badge-orange"
          tagClass="tag-duplicate"
          emptyMessage="No duplicate edges found"
          icon={
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-orange)" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          }
        />
      </div>

      {/* Raw JSON (collapsible) */}
      <RawJsonCard data={result} />
    </div>
  );
}

function RawJsonCard({ data }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="glass-card">
      <div
        className="section-header"
        style={{ cursor: "pointer", userSelect: "none" }}
        onClick={() => setOpen((v) => !v)}
        role="button"
        aria-expanded={open}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2">
          <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
        </svg>
        <h2>Raw JSON Response</h2>
        <svg
          style={{ marginLeft: "auto", transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      {open && (
        <div className="json-tree" style={{ marginTop: 4 }}>
          <pre style={{ color: "#a5d6ff", fontSize: "12px" }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
