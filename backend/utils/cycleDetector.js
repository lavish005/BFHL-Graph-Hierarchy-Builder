/**
 * cycleDetector.js
 * Detects cycles in a directed graph using DFS with coloring.
 *
 * Colors:
 *   WHITE (0) = unvisited
 *   GRAY  (1) = currently in recursion stack
 *   BLACK (2) = fully processed
 */

const WHITE = 0;
const GRAY = 1;
const BLACK = 2;

/**
 * Detects if the given adjacency list contains a cycle.
 * Returns the set of all nodes that are part of a cycle.
 *
 * @param {Map<string, string[]>} adjList - adjacency list
 * @param {Set<string>} allNodes - all nodes in the graph
 * @returns {{ hasCycle: boolean, cycleNodes: Set<string> }}
 */
function detectCycles(adjList, allNodes) {
  const color = new Map();
  const cycleNodes = new Set();

  // Initialize all nodes as WHITE
  for (const node of allNodes) {
    color.set(node, WHITE);
  }

  /**
   * DFS visit. Returns true if a cycle is detected from this node.
   * @param {string} node
   * @param {string[]} path - current recursion path
   * @returns {boolean}
   */
  function dfs(node, path) {
    color.set(node, GRAY);
    path.push(node);

    const neighbors = adjList.get(node) || [];
    let foundCycle = false;

    for (const neighbor of neighbors) {
      if (color.get(neighbor) === GRAY) {
        // Found a back edge → cycle
        // Mark all nodes in cycle
        const cycleStart = path.indexOf(neighbor);
        for (let i = cycleStart; i < path.length; i++) {
          cycleNodes.add(path[i]);
        }
        foundCycle = true;
      } else if (color.get(neighbor) === WHITE) {
        if (dfs(neighbor, path)) {
          foundCycle = true;
        }
      }
    }

    path.pop();
    color.set(node, BLACK);
    return foundCycle;
  }

  let hasCycle = false;
  for (const node of allNodes) {
    if (color.get(node) === WHITE) {
      if (dfs(node, [])) {
        hasCycle = true;
      }
    }
  }

  return { hasCycle, cycleNodes };
}

/**
 * Given the adjacency list, split nodes into:
 * - Groups that contain cycles
 * - Groups that are pure trees (DAGs)
 *
 * Uses SCC-like grouping via DFS traversal.
 *
 * @param {Map<string, string[]>} adjList
 * @param {Set<string>} allNodes
 * @returns {{
 *   cycleGroups: Array<Set<string>>,
 *   treeNodes: Set<string>
 * }}
 */
function partitionCyclesAndTrees(adjList, allNodes) {
  const { hasCycle, cycleNodes } = detectCycles(adjList, allNodes);

  if (!hasCycle) {
    return { cycleGroups: [], treeNodes: new Set(allNodes) };
  }

  // Find connected components among cycle nodes (treating edges as undirected for grouping)
  const visited = new Set();
  const cycleGroups = [];

  function bfsGroup(startNode) {
    const group = new Set();
    const queue = [startNode];
    visited.add(startNode);

    while (queue.length > 0) {
      const node = queue.shift();
      group.add(node);

      // Forward edges
      const fwdNeighbors = adjList.get(node) || [];
      for (const n of fwdNeighbors) {
        if (cycleNodes.has(n) && !visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }

      // Backward edges (reverse adjacency)
      for (const [src, dsts] of adjList.entries()) {
        if (cycleNodes.has(src) && dsts.includes(node) && !visited.has(src)) {
          visited.add(src);
          queue.push(src);
        }
      }
    }

    return group;
  }

  for (const node of cycleNodes) {
    if (!visited.has(node)) {
      const group = bfsGroup(node);
      cycleGroups.push(group);
    }
  }

  // treeNodes = all nodes that are NOT in any cycle group
  const treeNodes = new Set();
  for (const node of allNodes) {
    if (!cycleNodes.has(node)) {
      treeNodes.add(node);
    }
  }

  return { cycleGroups, treeNodes };
}

module.exports = { detectCycles, partitionCyclesAndTrees };
