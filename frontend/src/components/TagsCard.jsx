/**
 * TagsCard.jsx
 * Generic card for displaying lists of string tags (invalid entries, duplicate edges).
 */

import React from "react";

export default function TagsCard({ title, items, icon, badgeClass, tagClass, emptyMessage }) {
  return (
    <div className="glass-card">
      <div className="section-header">
        {icon}
        <h2>{title}</h2>
        <span className={`section-badge ${badgeClass}`}>{items.length}</span>
      </div>

      {items.length === 0 ? (
        <div className="empty-state" style={{ padding: "20px 0" }}>
          <div className="empty-state-icon">✅</div>
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <div className="tags-list">
          {items.map((item, i) => (
            <span key={i} className={`entry-tag ${tagClass}`}>
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
