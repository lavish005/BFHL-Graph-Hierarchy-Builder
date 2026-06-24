/**
 * tests/test.js
 * Manual integration tests for the BFHL API.
 * Run: node tests/test.js
 * Requires the server to be running on port 5000.
 */

const http = require("http");

const BASE_URL = "http://localhost:5000";

let passed = 0;
let failed = 0;

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const options = {
      hostname: "localhost",
      port: 5000,
      path,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
      },
    };

    const req = http.request(options, (res) => {
      let raw = "";
      res.on("data", (chunk) => (raw += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, body: raw });
        }
      });
    });

    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function assert(condition, testName, got) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (got !== undefined) {
      console.error(`     Got:`, JSON.stringify(got, null, 2));
    }
    failed++;
  }
}

async function runTests() {
  console.log("═══════════════════════════════════════════════");
  console.log("       BFHL API - Integration Tests            ");
  console.log("═══════════════════════════════════════════════\n");

  // ── TEST 1: Basic valid tree ─────────────────────────────────────────────
  console.log("TEST 1: Basic tree A->B, A->C, B->D");
  {
    const res = await post("/bfhl", { data: ["A->B", "A->C", "B->D"] });
    const h = res.body.hierarchies[0];
    assert(res.status === 200, "Status 200", res.status);
    assert(res.body.hierarchies.length === 1, "1 hierarchy", res.body.hierarchies.length);
    assert(h.root === "A", "Root is A", h.root);
    assert(h.depth === 3, "Depth is 3", h.depth);
    assert(h.tree.A.B.D !== undefined, "A->B->D in tree", h.tree);
    assert(h.tree.A.C !== undefined, "A->C in tree", h.tree);
    assert(res.body.invalid_entries.length === 0, "No invalid entries");
    assert(res.body.duplicate_edges.length === 0, "No duplicates");
    console.log("");
  }

  // ── TEST 2: Invalid entries ──────────────────────────────────────────────
  console.log("TEST 2: Invalid entries");
  {
    const res = await post("/bfhl", {
      data: ["hello", "1->2", "AB->C", "A-B", "A->", "A->A", ""],
    });
    assert(res.status === 200, "Status 200", res.status);
    assert(res.body.invalid_entries.length === 7, "7 invalid entries", res.body.invalid_entries.length);
    assert(res.body.hierarchies.length === 0, "0 hierarchies", res.body.hierarchies.length);
    console.log("");
  }

  // ── TEST 3: Duplicate edges ──────────────────────────────────────────────
  console.log("TEST 3: Duplicate edges A->B three times");
  {
    const res = await post("/bfhl", { data: ["A->B", "A->B", "A->B"] });
    assert(res.status === 200, "Status 200", res.status);
    assert(
      res.body.duplicate_edges.includes("A->B"),
      "duplicate_edges has A->B",
      res.body.duplicate_edges
    );
    assert(
      res.body.duplicate_edges.length === 1,
      "Only one entry in duplicate_edges",
      res.body.duplicate_edges.length
    );
    console.log("");
  }

  // ── TEST 4: Multi-parent rule ────────────────────────────────────────────
  console.log("TEST 4: Multi-parent rule A->D and B->D (D's parent = A)");
  {
    const res = await post("/bfhl", { data: ["A->D", "B->D"] });
    assert(res.status === 200, "Status 200", res.status);
    // D should only appear as child of A (first parent wins)
    const hierarchies = res.body.hierarchies;
    let dFoundUnderA = false;
    let dFoundUnderB = false;
    for (const h of hierarchies) {
      if (h.root === "A" && h.tree.A && h.tree.A.D !== undefined) dFoundUnderA = true;
      if (h.root === "B" && h.tree.B && h.tree.B.D !== undefined) dFoundUnderB = true;
    }
    assert(dFoundUnderA, "D is child of A (first parent)", hierarchies);
    assert(!dFoundUnderB, "D is NOT child of B (multi-parent rule)", hierarchies);
    console.log("");
  }

  // ── TEST 5: Cycle detection ──────────────────────────────────────────────
  console.log("TEST 5: Cycle A->B, B->C, C->A");
  {
    const res = await post("/bfhl", { data: ["A->B", "B->C", "C->A"] });
    assert(res.status === 200, "Status 200", res.status);
    const h = res.body.hierarchies[0];
    assert(h !== undefined, "Has a hierarchy", res.body.hierarchies);
    assert(h.has_cycle === true, "has_cycle is true", h);
    assert(h.depth === undefined, "No depth field for cycles", h);
    assert(
      Object.keys(h.tree).length === 0,
      "Empty tree for cycle",
      h.tree
    );
    console.log("");
  }

  // ── TEST 6: Multiple trees ───────────────────────────────────────────────
  console.log("TEST 6: Multiple trees: A->B and C->D");
  {
    const res = await post("/bfhl", { data: ["A->B", "C->D"] });
    assert(res.status === 200, "Status 200", res.status);
    assert(res.body.hierarchies.length === 2, "2 hierarchies", res.body.hierarchies.length);
    assert(res.body.summary.total_trees === 2, "summary.total_trees = 2", res.body.summary);
    assert(res.body.summary.total_cycles === 0, "summary.total_cycles = 0", res.body.summary);
    console.log("");
  }

  // ── TEST 7: Summary largest_tree_root tie-break ──────────────────────────
  console.log("TEST 7: Tie-break - two trees same depth, A vs C (A wins)");
  {
    const res = await post("/bfhl", { data: ["A->B", "C->D"] });
    assert(res.status === 200, "Status 200", res.status);
    // Both trees have depth 2, A < C lexicographically
    assert(
      res.body.summary.largest_tree_root === "A",
      "largest_tree_root = A (lex tie-break)",
      res.body.summary.largest_tree_root
    );
    console.log("");
  }

  // ── TEST 8: Mixed valid + invalid + cycle ────────────────────────────────
  console.log("TEST 8: Mixed input");
  {
    const res = await post("/bfhl", {
      data: ["A->B", "B->C", "C->A", "D->E", "bad", "1->2", "D->E"],
    });
    assert(res.status === 200, "Status 200", res.status);
    assert(res.body.invalid_entries.length === 2, "2 invalid entries", res.body.invalid_entries);
    assert(res.body.duplicate_edges.length === 1, "1 duplicate edge", res.body.duplicate_edges);
    assert(res.body.summary.total_cycles === 1, "1 cycle", res.body.summary);
    assert(res.body.summary.total_trees === 1, "1 tree (D-E)", res.body.summary);
    console.log("");
  }

  // ── TEST 9: Single node chain ────────────────────────────────────────────
  console.log("TEST 9: Single chain A->B->C->D (depth 4)");
  {
    const res = await post("/bfhl", { data: ["A->B", "B->C", "C->D"] });
    assert(res.status === 200, "Status 200", res.status);
    const h = res.body.hierarchies[0];
    assert(h.root === "A", "Root is A", h.root);
    assert(h.depth === 4, "Depth is 4", h.depth);
    console.log("");
  }

  // ── TEST 10: Empty data array ────────────────────────────────────────────
  console.log("TEST 10: Empty data array");
  {
    const res = await post("/bfhl", { data: [] });
    assert(res.status === 200, "Status 200", res.status);
    assert(res.body.hierarchies.length === 0, "0 hierarchies", res.body.hierarchies.length);
    assert(res.body.summary.total_trees === 0, "0 trees", res.body.summary);
    console.log("");
  }

  // ── RESULTS ─────────────────────────────────────────────────────────────
  console.log("═══════════════════════════════════════════════");
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log("═══════════════════════════════════════════════");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("❌ Could not connect to server. Is it running on port 5000?");
  console.error(err.message);
  process.exit(1);
});
