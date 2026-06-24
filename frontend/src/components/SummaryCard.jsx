/**
 * SummaryCard.jsx
 * Shows the summary stats: total_trees, total_cycles, largest_tree_root.
 */

import React from "react";

export default function SummaryCard({ summary }) {
  const stats = [
    {
      value: summary.total_trees,
      label: "Total Trees",
      gradient: "var(--gradient-blue)",
      icon: "🌲",
    },
    {
      value: summary.total_cycles,
      label: "Total Cycles",
      gradient: "var(--gradient-orange)",
      icon: "🔄",
    },
    {
      value: summary.largest_tree_root || "—",
      label: "Largest Tree Root",
      gradient: "var(--gradient-purple)",
      icon: "👑",
    },
  ];

  return (
    <div className="glass-card">
      <div className="section-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2">
          <path d="M3 3v18h18" />
          <path d="M18 17V9" />
          <path d="M13 17V5" />
          <path d="M8 17v-3" />
        </svg>
        <h2>Summary</h2>
      </div>

      <div className="summary-grid">
        {stats.map((stat, i) => (
          <div key={i} className="summary-stat">
            <div style={{ fontSize: "1.4rem", marginBottom: 6 }}>{stat.icon}</div>
            <div
              className="summary-stat-value"
              style={{ background: stat.gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}
            >
              {stat.value}
            </div>
            <div className="summary-stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
