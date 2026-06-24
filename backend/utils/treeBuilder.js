/**
 * treeBuilder.js
 * Builds nested tree objects and computes depth for tree hierarchies.
 * Also generates cycle hierarchy objects.
 */

/**
 * Recursively builds a nested tree object starting from `node`.
 * @param {string} node
 * @param {Map<string, string[]>} adjList
 * @param {Set<string>} visited - guard against infinite recursion
 * @returns {Object} nested tree object
 */
function buildTreeObject(node, adjList, visited = new Set()) {
  if (visited.has(node)) return {};
  visited.add(node);

  const children = adjList.get(node) || [];
  const treeNode = {};

  for (const child of children) {
    treeNode[child] = buildTreeObject(child, adjList, new Set(visited));
  }

  return treeNode;
}

/**
 * Computes the maximum depth (node count from root to deepest leaf).
 * @param {Object} treeObj - nested tree object
 * @returns {number}
 */
function computeDepth(treeObj) {
  const keys = Object.keys(treeObj);
  if (keys.length === 0) return 0;

  let maxChildDepth = 0;
  for (const key of keys) {
    const childDepth = computeDepth(treeObj[key]);
    if (childDepth > maxChildDepth) {
      maxChildDepth = childDepth;
    }
  }
  return maxChildDepth + 1;
}

/**
 * Builds a full hierarchy object for a normal (non-cycle) tree.
 * @param {string} root
 * @param {Map<string, string[]>} adjList
 * @returns {{ root: string, tree: Object, depth: number }}
 */
function buildTreeHierarchy(root, adjList) {
  const innerTree = buildTreeObject(root, adjList);
  const treeObj = { [root]: innerTree };
  const depth = 1 + computeDepth(innerTree); // root counts as 1

  return {
    root,
    tree: treeObj,
    depth,
  };
}

/**
 * Builds a cycle hierarchy object.
 * Per spec: return root, empty tree, has_cycle: true (no depth).
 * @param {Set<string>} cycleGroup - set of nodes in the cycle
 * @param {Map<string, string[]>} adjList  (unused currently, kept for extensibility)
 * @returns {{ root: string, tree: Object, has_cycle: boolean }}
 */
function buildCycleHierarchy(cycleGroup, adjList, parentMap) {
  // Find if any node in the group has NO parent within the group
  // If such a node exists it could be an "entry point" (external root)
  // Otherwise use lexicographically smallest node as root

  const groupArr = Array.from(cycleGroup).sort();

  // Check if any node in the cycle group has no parent OR has a parent outside the cycle group
  let root = null;

  for (const node of groupArr) {
    const parent = parentMap.get(node);
    if (!parent || !cycleGroup.has(parent)) {
      // This node's parent is outside the group or it has no parent
      root = node;
      break;
    }
  }

  // Pure cycle: all nodes have parents within the group → lexicographically smallest
  if (root === null) {
    root = groupArr[0]; // already sorted, so first is lex smallest
  }

  return {
    root,
    tree: {},
    has_cycle: true,
  };
}

module.exports = { buildTreeHierarchy, buildCycleHierarchy, computeDepth };
