/**
 * TreeViewer.jsx
 * Renders a nested tree object as an indented visual tree.
 */

import React from "react";

const NODE_COLORS = [
  "#63b3ed", // blue
  "#b794f4", // purple
  "#68d391", // green
  "#f6ad55", // orange
  "#76e4f7", // cyan
  "#fc8181", // red
];

function getColor(depth) {
  return NODE_COLORS[depth % NODE_COLORS.length];
}

function TreeNode({ name, children, depth = 0 }) {
  const color = getColor(depth);
  const hasChildren = children && Object.keys(children).length > 0;
  const prefix = depth === 0 ? "" : "  ".repeat(depth);
  const connector = depth === 0 ? "" : "├─ ";

  return (
    <div style={{ marginLeft: depth === 0 ? 0 : 16 }}>
      <div className="tree-node">
        {depth > 0 && (
          <span className="tree-connector" style={{ color: "var(--text-muted)" }}>
            {"─".repeat(1)}
          </span>
        )}
        <span
          className="tree-node-name"
          style={{
            background: `${color}18`,
            color: color,
            border: `1px solid ${color}30`,
          }}
        >
          {name}
        </span>
        {!hasChildren && (
          <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: 6 }}>
            leaf
          </span>
        )}
      </div>
      {hasChildren && (
        <div style={{ marginLeft: 20, borderLeft: `1px dashed ${color}25`, paddingLeft: 8, marginTop: 2 }}>
          {Object.entries(children).map(([childName, grandChildren]) => (
            <TreeNode
              key={childName}
              name={childName}
              children={grandChildren}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * @param {{ treeObj: object }} props
 *   treeObj = { A: { B: { D: {} }, C: {} } }
 */
export default function TreeViewer({ treeObj }) {
  if (!treeObj || Object.keys(treeObj).length === 0) {
    return (
      <div style={{ color: "var(--text-muted)", fontSize: "13px", fontFamily: "var(--font-mono)" }}>
        (empty tree)
      </div>
    );
  }

  return (
    <div className="tree-visual">
      {Object.entries(treeObj).map(([rootName, children]) => (
        <TreeNode key={rootName} name={rootName} children={children} depth={0} />
      ))}
    </div>
  );
}
