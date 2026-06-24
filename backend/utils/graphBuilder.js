/**
 * graphBuilder.js
 * Builds an adjacency list and node set from valid edges.
 * Also enforces the multi-parent rule (first parent wins).
 */

/**
 * Builds the graph structures from valid edges.
 *
 * Multi-parent rule:
 *   - Each node can have at most ONE parent.
 *   - If a second edge X->D arrives where D already has a parent, it is silently ignored.
 *
 * @param {Array<{from: string, to: string, edge: string}>} validEdges
 * @returns {{
 *   adjList: Map<string, string[]>,   // parent -> [children]
 *   parentMap: Map<string, string>,   // child -> parent
 *   allNodes: Set<string>
 * }}
 */
function buildGraph(validEdges) {
  /** parent → children */
  const adjList = new Map();
  /** child → parent (first parent wins) */
  const parentMap = new Map();
  const allNodes = new Set();

  for (const { from, to } of validEdges) {
    allNodes.add(from);
    allNodes.add(to);

    // Multi-parent rule: skip if `to` already has a parent
    if (parentMap.has(to)) {
      continue;
    }

    parentMap.set(to, from);

    if (!adjList.has(from)) {
      adjList.set(from, []);
    }
    adjList.get(from).push(to);
  }

  // Ensure every node appears in adjList (even leaf nodes)
  for (const node of allNodes) {
    if (!adjList.has(node)) {
      adjList.set(node, []);
    }
  }

  return { adjList, parentMap, allNodes };
}

module.exports = { buildGraph };
