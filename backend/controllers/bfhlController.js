/**
 * bfhlController.js
 * Orchestrates the full BFHL logic pipeline:
 *  1. Validate entries
 *  2. Detect duplicates
 *  3. Build graph (multi-parent rule)
 *  4. Detect cycles
 *  5. Build tree/cycle hierarchies
 *  6. Compute summary
 */

const { processEntries } = require("../utils/validator");
const { buildGraph } = require("../utils/graphBuilder");
const { partitionCyclesAndTrees } = require("../utils/cycleDetector");
const { buildTreeHierarchy, buildCycleHierarchy } = require("../utils/treeBuilder");

// ─── Identity Constants ────────────────────────────────────────────────────────
// TODO: Replace with your actual details before submission
const USER_ID = "lavish_garg_24062003";
const EMAIL_ID = "lavish.garg2021@vitbhopal.ac.in";
const COLLEGE_ROLL_NUMBER = "21BCE11481";

/**
 * POST /bfhl controller
 */
async function handleBfhl(req, res) {
  try {
    const { data } = req.body;

    // ── Step 1: Validate & Deduplicate ──────────────────────────────────────
    const { validEdges, invalidEntries, duplicateEdges } = processEntries(data);

    // ── Step 2: Build Graph ──────────────────────────────────────────────────
    const { adjList, parentMap, allNodes } = buildGraph(validEdges);

    // ── Step 3: Partition into cycle groups and tree nodes ───────────────────
    const { cycleGroups, treeNodes } = partitionCyclesAndTrees(adjList, allNodes);

    // ── Step 4: Identify tree roots ─────────────────────────────────────────
    // A tree root is a node in treeNodes that:
    //   - Has no parent (never appears as a child in parentMap among treeNodes)
    const treeRoots = [];
    for (const node of treeNodes) {
      const parent = parentMap.get(node);
      // Root if no parent, or parent is inside a cycle group (external root)
      if (!parent || !treeNodes.has(parent)) {
        treeRoots.push(node);
      }
    }
    treeRoots.sort(); // stable, deterministic ordering

    // ── Step 5: Build hierarchies ────────────────────────────────────────────
    const hierarchies = [];

    // Non-cycle trees
    const treeHierarchies = [];
    for (const root of treeRoots) {
      const h = buildTreeHierarchy(root, adjList);
      treeHierarchies.push(h);
      hierarchies.push(h);
    }

    // Cycle hierarchies
    const cycleHierarchies = [];
    for (const group of cycleGroups) {
      const h = buildCycleHierarchy(group, adjList, parentMap);
      cycleHierarchies.push(h);
      hierarchies.push(h);
    }

    // ── Step 6: Build Summary ────────────────────────────────────────────────
    let largestTreeRoot = "";
    if (treeHierarchies.length > 0) {
      let largest = treeHierarchies[0];
      for (let i = 1; i < treeHierarchies.length; i++) {
        const curr = treeHierarchies[i];
        if (
          curr.depth > largest.depth ||
          (curr.depth === largest.depth && curr.root < largest.root)
        ) {
          largest = curr;
        }
      }
      largestTreeRoot = largest.root;
    }

    const summary = {
      total_trees: treeHierarchies.length,
      total_cycles: cycleHierarchies.length,
      largest_tree_root: largestTreeRoot,
    };

    // ── Step 7: Build Response ───────────────────────────────────────────────
    const response = {
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies,
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary,
    };

    return res.status(200).json(response);
  } catch (err) {
    console.error("[BFHL Error]", err);
    return res.status(500).json({ error: "Internal server error", details: err.message });
  }
}

module.exports = { handleBfhl };
