/**
 * full_test.js
 * ═══════════════════════════════════════════════════════════════
 * EXHAUSTIVE BFHL API TEST SUITE
 * Covers: Validation, Duplicates, Multi-parent, Cycles, Trees,
 *         Summary, Edge Cases, HTTP errors, Performance, Malformed body
 * ═══════════════════════════════════════════════════════════════
 * Run: node tests/full_test.js   (server must be on :5000)
 */

const http = require("http");

// ── Helpers ──────────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
let sectionFailed = 0;
const failures = [];

function section(name) {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  ${name}`);
  console.log("═".repeat(60));
  sectionFailed = 0;
}

function assert(condition, testName, got, expected) {
  if (condition) {
    console.log(`  ✅  ${testName}`);
    passed++;
  } else {
    console.error(`  ❌  ${testName}`);
    if (expected !== undefined) console.error(`       Expected: ${JSON.stringify(expected)}`);
    if (got      !== undefined) console.error(`       Got:      ${JSON.stringify(got)}`);
    failed++;
    sectionFailed++;
    failures.push({ testName, got, expected });
  }
}

function assertIncludes(arr, val, label) {
  assert(Array.isArray(arr) && arr.includes(val), label, arr, `includes "${val}"`);
}

function assertLength(arr, n, label) {
  assert(Array.isArray(arr) && arr.length === n, label, arr?.length, n);
}

function post(path, body, rawBody = null) {
  return new Promise((resolve, reject) => {
    const data = rawBody !== null ? rawBody : JSON.stringify(body);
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
      res.on("data", (c) => (raw += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: "localhost", port: 5000, path, method: "GET" }, (res) => {
      let raw = "";
      res.on("data", (c) => (raw += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on("error", reject);
    req.end();
  });
}

// ── TESTS ─────────────────────────────────────────────────────────────────────

async function run() {
  console.log("\n╔══════════════════════════════════════════════════════════╗");
  console.log("║        BFHL API — EXHAUSTIVE TEST SUITE                 ║");
  console.log("╚══════════════════════════════════════════════════════════╝");

  // ══════════════════════════════════════════════════════════════
  // SECTION 1 — RESPONSE STRUCTURE
  // ══════════════════════════════════════════════════════════════
  section("SECTION 1 — Response Structure & Identity Fields");
  {
    const r = await post("/bfhl", { data: ["A->B"] });
    assert(r.status === 200, "HTTP 200 OK", r.status, 200);
    assert(typeof r.body.user_id            === "string", "user_id is string",            typeof r.body.user_id);
    assert(typeof r.body.email_id           === "string", "email_id is string",           typeof r.body.email_id);
    assert(typeof r.body.college_roll_number === "string", "college_roll_number is string", typeof r.body.college_roll_number);
    assert(Array.isArray(r.body.hierarchies),   "hierarchies is array",   typeof r.body.hierarchies);
    assert(Array.isArray(r.body.invalid_entries), "invalid_entries is array", typeof r.body.invalid_entries);
    assert(Array.isArray(r.body.duplicate_edges), "duplicate_edges is array", typeof r.body.duplicate_edges);
    assert(typeof r.body.summary === "object" && r.body.summary !== null, "summary is object", typeof r.body.summary);
    assert("total_trees"       in r.body.summary, "summary.total_trees exists");
    assert("total_cycles"      in r.body.summary, "summary.total_cycles exists");
    assert("largest_tree_root" in r.body.summary, "summary.largest_tree_root exists");
    assert(r.body.user_id.length > 0, "user_id is non-empty", r.body.user_id);
    assert(r.body.email_id.includes("@"), "email_id contains @", r.body.email_id);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 2 — VALIDATION: ALL INVALID FORMATS
  // ══════════════════════════════════════════════════════════════
  section("SECTION 2 — Validation: Invalid Entry Formats");
  {
    const invalidInputs = [
      "hello",       // plain word
      "1->2",        // digits
      "AB->C",       // multi-char source
      "A->BC",       // multi-char dest
      "a->b",        // lowercase
      "A-B",         // wrong separator
      "A->",         // missing dest
      "->B",         // missing source
      "A->A",        // self-loop
      "B->B",        // self-loop second letter
      "Z->Z",        // self-loop last letter
      "",            // empty string
      "   ",         // whitespace only
      "A ->B",       // space inside (after trim becomes A ->B which doesn't match)
      "A->B->C",     // chain not allowed
      "A>B",         // missing dash
      "A=>B",        // wrong arrow
      "1",           // single digit
      "!->@",        // special chars
      "A->b",        // lowercase dest
      null,          // null element
      123,           // number element
      true,          // boolean element
      {},            // object element
    ];

    const r = await post("/bfhl", { data: invalidInputs });
    assert(r.status === 200, "HTTP 200 even with all-invalid data");
    assert(r.body.hierarchies.length === 0, "0 hierarchies for all-invalid data", r.body.hierarchies.length, 0);
    // Every input should be in invalid_entries
    assert(r.body.invalid_entries.length > 0, "invalid_entries is non-empty", r.body.invalid_entries.length);
    // Specifically confirm some
    assertIncludes(r.body.invalid_entries, "hello",   "hello in invalid_entries");
    assertIncludes(r.body.invalid_entries, "1->2",    "1->2 in invalid_entries");
    assertIncludes(r.body.invalid_entries, "AB->C",   "AB->C in invalid_entries");
    assertIncludes(r.body.invalid_entries, "A-B",     "A-B in invalid_entries");
    assertIncludes(r.body.invalid_entries, "A->A",    "A->A (self-loop) in invalid_entries");
    assertIncludes(r.body.invalid_entries, "B->B",    "B->B (self-loop) in invalid_entries");
    assertIncludes(r.body.invalid_entries, "a->b",    "a->b in invalid_entries");
    assertIncludes(r.body.invalid_entries, "A->B->C", "A->B->C chain in invalid_entries");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 3 — VALIDATION: VALID FORMATS (ALL 26 LETTERS)
  // ══════════════════════════════════════════════════════════════
  section("SECTION 3 — Validation: Valid Entry Formats");
  {
    // A->B through Y->Z (adjacent pairs, no conflict)
    const validEdges = [];
    for (let i = 0; i < 25; i++) {
      validEdges.push(`${String.fromCharCode(65 + i)}->${String.fromCharCode(65 + i + 1)}`);
    }
    // But this creates a single chain A->B->C->...->Z, so only A is root
    // Just test that A->B, C->D, E->F etc (non-overlapping pairs) all parse as valid
    const pairEdges = ["A->B", "C->D", "E->F", "G->H", "Y->Z"];
    const r = await post("/bfhl", { data: pairEdges });
    assert(r.status === 200, "Valid edges: HTTP 200");
    assertLength(r.body.invalid_entries, 0, "No invalid entries for valid edges");
    assertLength(r.body.duplicate_edges, 0, "No duplicates for unique valid edges");

    // Test edge with spaces that should be trimmed
    const r2 = await post("/bfhl", { data: ["  A->B  ", "  C->D  "] });
    assert(r2.status === 200, "Trimmed edges: HTTP 200");
    assertLength(r2.body.invalid_entries, 0, "Trimmed edges are valid (spaces stripped)");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 4 — DUPLICATE EDGE DETECTION
  // ══════════════════════════════════════════════════════════════
  section("SECTION 4 — Duplicate Edge Detection");
  {
    // 4a: Same edge 3×
    const r1 = await post("/bfhl", { data: ["A->B", "A->B", "A->B"] });
    assertIncludes(r1.body.duplicate_edges, "A->B", "A->B listed once in duplicates (3 copies)");
    assertLength(r1.body.duplicate_edges, 1, "Only 1 entry in duplicate_edges (not 2 for 3 copies)");
    assertLength(r1.body.hierarchies, 1, "Still 1 tree built from unique edge");

    // 4b: Two different duplicates
    const r2 = await post("/bfhl", { data: ["A->B", "A->B", "C->D", "C->D"] });
    assertLength(r2.body.duplicate_edges, 2, "Two duplicate edges tracked separately");
    assertIncludes(r2.body.duplicate_edges, "A->B", "A->B in duplicates");
    assertIncludes(r2.body.duplicate_edges, "C->D", "C->D in duplicates");

    // 4c: Non-duplicate should NOT appear in duplicate_edges
    const r3 = await post("/bfhl", { data: ["A->B", "A->C"] });
    assertLength(r3.body.duplicate_edges, 0, "Non-duplicate edges: empty duplicate_edges");

    // 4d: Duplicate mixed with unique
    const r4 = await post("/bfhl", { data: ["A->B", "A->B", "A->C"] });
    assertLength(r4.body.duplicate_edges, 1, "Only the actually-duplicated edge appears");
    assert(!r4.body.duplicate_edges.includes("A->C"), "A->C (unique) not in duplicates");

    // 4e: Same edge 10 times → only 1 duplicate entry
    const r5 = await post("/bfhl", { data: Array(10).fill("X->Y") });
    assertLength(r5.body.duplicate_edges, 1, "10× same edge → only 1 duplicate_edges entry");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 5 — MULTI-PARENT RULE
  // ══════════════════════════════════════════════════════════════
  section("SECTION 5 — Multi-Parent Rule (First Parent Wins)");
  {
    // 5a: Basic multi-parent
    const r1 = await post("/bfhl", { data: ["A->D", "B->D"] });
    assert(r1.status === 200, "Multi-parent: HTTP 200");
    // D should be under A (first parent)
    const hA = r1.body.hierarchies.find(h => h.root === "A");
    const hB = r1.body.hierarchies.find(h => h.root === "B");
    assert(hA !== undefined, "Tree rooted at A exists");
    assert(hA?.tree?.A?.D !== undefined, "D is under A");
    // B should still exist as its own root (no children since D was taken)
    assert(hB !== undefined, "B exists as its own root (childless)");
    assert(hB?.tree?.B !== undefined, "B's tree exists");
    assert(Object.keys(hB?.tree?.B || {}).length === 0, "B has no children (D was taken)");

    // 5b: Order matters — second parent silently ignored (no error, no duplicate)
    assert(r1.body.invalid_entries.length === 0, "No invalid_entries for multi-parent input");
    assert(r1.body.duplicate_edges.length === 0,  "No duplicate_edges for multi-parent input");

    // 5c: Three candidates for same child — only first wins
    const r2 = await post("/bfhl", { data: ["A->Z", "B->Z", "C->Z"] });
    const hA2 = r2.body.hierarchies.find(h => h.root === "A");
    assert(hA2?.tree?.A?.Z !== undefined, "A->Z: first parent wins in 3-way contest");
    const hB2 = r2.body.hierarchies.find(h => h.root === "B");
    assert(Object.keys(hB2?.tree?.B || {}).length === 0, "B has no children (Z taken by A)");

    // 5d: Child of child contested
    const r3 = await post("/bfhl", { data: ["A->B", "B->C", "X->C"] });
    const hA3 = r3.body.hierarchies.find(h => h.root === "A");
    assert(hA3?.tree?.A?.B?.C !== undefined, "A->B->C: B is first parent of C");
    const hX3 = r3.body.hierarchies.find(h => h.root === "X");
    assert(Object.keys(hX3?.tree?.X || {}).length === 0, "X has no children (C taken by B)");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 6 — TREE CONSTRUCTION & DEPTH
  // ══════════════════════════════════════════════════════════════
  section("SECTION 6 — Tree Construction & Depth Calculation");
  {
    // 6a: Depth 1 (single node — no edges? no, single edge = 2 nodes = depth 2)
    const r1 = await post("/bfhl", { data: ["A->B"] });
    const h1 = r1.body.hierarchies[0];
    assert(h1.depth === 2, "Single edge: depth 2", h1.depth, 2);

    // 6b: Linear chain depth 3
    const r2 = await post("/bfhl", { data: ["A->B", "B->C"] });
    const h2 = r2.body.hierarchies[0];
    assert(h2.depth === 3, "Chain A->B->C: depth 3", h2.depth, 3);

    // 6c: Linear chain depth 4
    const r3 = await post("/bfhl", { data: ["A->B", "B->C", "C->D"] });
    const h3 = r3.body.hierarchies[0];
    assert(h3.depth === 4, "Chain A->B->C->D: depth 4", h3.depth, 4);

    // 6d: Wide tree (branching) — depth still 2
    const r4 = await post("/bfhl", { data: ["A->B", "A->C", "A->D", "A->E"] });
    const h4 = r4.body.hierarchies[0];
    assert(h4.root === "A", "Wide tree root is A");
    assert(h4.depth === 2, "Wide tree (4 children) depth 2", h4.depth, 2);
    assert(h4.tree.A.B !== undefined, "B child present");
    assert(h4.tree.A.C !== undefined, "C child present");
    assert(h4.tree.A.D !== undefined, "D child present");
    assert(h4.tree.A.E !== undefined, "E child present");

    // 6e: Unbalanced tree — longest branch wins depth
    const r5 = await post("/bfhl", { data: ["A->B", "A->C", "B->D", "D->E"] });
    const h5 = r5.body.hierarchies[0];
    // A->B->D->E = 4, A->C = 2 → depth should be 4
    assert(h5.depth === 4, "Unbalanced tree: longest branch depth 4", h5.depth, 4);

    // 6f: Tree structure correctness
    const r6 = await post("/bfhl", { data: ["A->B", "A->C", "B->D"] });
    const h6 = r6.body.hierarchies[0];
    assert(JSON.stringify(h6.tree) === JSON.stringify({ A: { B: { D: {} }, C: {} } }),
      "Tree structure matches exactly", h6.tree, { A: { B: { D: {} }, C: {} } });

    // 6g: Multiple trees — each has correct depth
    const r7 = await post("/bfhl", { data: ["A->B", "A->C", "X->Y", "Y->Z"] });
    const hA = r7.body.hierarchies.find(h => h.root === "A");
    const hX = r7.body.hierarchies.find(h => h.root === "X");
    assert(hA?.depth === 2, "Tree A depth 2", hA?.depth, 2);
    assert(hX?.depth === 3, "Tree X depth 3 (X->Y->Z)", hX?.depth, 3);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 7 — CYCLE DETECTION
  // ══════════════════════════════════════════════════════════════
  section("SECTION 7 — Cycle Detection");
  {
    // 7a: Simple 3-node cycle A->B->C->A
    const r1 = await post("/bfhl", { data: ["A->B", "B->C", "C->A"] });
    assert(r1.status === 200, "Cycle: HTTP 200");
    assertLength(r1.body.hierarchies, 1, "Cycle: 1 hierarchy");
    const h1 = r1.body.hierarchies[0];
    assert(h1.has_cycle === true, "has_cycle is true");
    assert(h1.depth === undefined, "No depth field on cycle hierarchy");
    assert(Object.keys(h1.tree).length === 0, "cycle tree is {}");
    assert(typeof h1.root === "string" && h1.root.length === 1, "cycle root is single letter");

    // 7b: 2-node cycle A->B, B->A
    const r2 = await post("/bfhl", { data: ["A->B", "B->A"] });
    const h2 = r2.body.hierarchies[0];
    assert(h2.has_cycle === true, "2-node cycle: has_cycle true");
    assert(Object.keys(h2.tree).length === 0, "2-node cycle: empty tree");

    // 7c: Lexicographically smallest root for pure cycle
    const r3 = await post("/bfhl", { data: ["B->C", "C->D", "D->B"] });
    // All three nodes in cycle, no external root → lex smallest = B
    assert(r3.body.hierarchies[0].has_cycle === true, "B->C->D->B is cycle");
    assert(r3.body.hierarchies[0].root === "B", "Pure cycle root = B (lex smallest)", r3.body.hierarchies[0].root, "B");

    // 7d: Summary: cycles count correctly
    const r4 = await post("/bfhl", { data: ["A->B", "B->C", "C->A"] });
    assert(r4.body.summary.total_cycles === 1, "1 cycle in summary", r4.body.summary.total_cycles, 1);
    assert(r4.body.summary.total_trees  === 0, "0 trees in summary for pure cycle", r4.body.summary.total_trees, 0);

    // 7e: Cycle + separate tree
    const r5 = await post("/bfhl", { data: ["A->B", "B->A", "X->Y", "Y->Z"] });
    assert(r5.body.summary.total_cycles === 1, "Mixed: 1 cycle", r5.body.summary.total_cycles, 1);
    assert(r5.body.summary.total_trees  === 1, "Mixed: 1 tree",  r5.body.summary.total_trees,  1);
    assert(r5.body.summary.largest_tree_root === "X", "Largest tree root = X", r5.body.summary.largest_tree_root, "X");

    // 7f: Two separate cycles
    const r6 = await post("/bfhl", { data: ["A->B", "B->A", "C->D", "D->C"] });
    assert(r6.body.summary.total_cycles === 2, "Two separate cycles counted", r6.body.summary.total_cycles, 2);
    assert(r6.body.summary.total_trees  === 0, "No trees when only cycles", r6.body.summary.total_trees, 0);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 8 — SUMMARY LOGIC
  // ══════════════════════════════════════════════════════════════
  section("SECTION 8 — Summary Correctness");
  {
    // 8a: Multiple trees, largest by depth
    const r1 = await post("/bfhl", { data: ["A->B", "C->D", "D->E", "E->F"] });
    // Tree A: depth 2; Tree C: depth 4 → largest = C
    assert(r1.body.summary.total_trees === 2,   "2 trees total",   r1.body.summary.total_trees, 2);
    assert(r1.body.summary.total_cycles === 0,  "0 cycles",        r1.body.summary.total_cycles, 0);
    assert(r1.body.summary.largest_tree_root === "C", "C is largest tree (depth 4)", r1.body.summary.largest_tree_root, "C");

    // 8b: Tie-break (same depth) → lex smaller root
    const r2 = await post("/bfhl", { data: ["A->B", "C->D"] });
    // Both depth 2, A < C → A wins
    assert(r2.body.summary.largest_tree_root === "A", "Depth-tie: A beats C lexicographically", r2.body.summary.largest_tree_root, "A");

    // 8c: Tie three trees same depth → lex smallest
    const r3 = await post("/bfhl", { data: ["C->D", "A->B", "M->N"] });
    assert(r3.body.summary.largest_tree_root === "A", "Three-way tie: A is lex smallest", r3.body.summary.largest_tree_root, "A");

    // 8d: largest_tree_root is empty string when no trees
    const r4 = await post("/bfhl", { data: ["A->B", "B->A"] });
    assert(r4.body.summary.largest_tree_root === "", "No trees: largest_tree_root = ''", r4.body.summary.largest_tree_root, "");

    // 8e: Empty input → all zeros
    const r5 = await post("/bfhl", { data: [] });
    assert(r5.body.summary.total_trees  === 0, "Empty input: 0 trees");
    assert(r5.body.summary.total_cycles === 0, "Empty input: 0 cycles");
    assert(r5.body.summary.largest_tree_root === "", "Empty input: largest_tree_root = ''");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 9 — EDGE CASES & BOUNDARY CONDITIONS
  // ══════════════════════════════════════════════════════════════
  section("SECTION 9 — Edge Cases & Boundary Conditions");
  {
    // 9a: Single valid edge
    const r1 = await post("/bfhl", { data: ["A->B"] });
    assert(r1.body.hierarchies.length === 1, "Single edge: 1 hierarchy");
    assert(r1.body.hierarchies[0].root === "A", "Single edge: root A");
    assert(r1.body.hierarchies[0].depth === 2,  "Single edge: depth 2");

    // 9b: All 26 uppercase letters as a long chain
    const chain = [];
    for (let i = 0; i < 25; i++) {
      chain.push(`${String.fromCharCode(65 + i)}->${String.fromCharCode(65 + i + 1)}`);
    }
    const r2 = await post("/bfhl", { data: chain });
    assert(r2.body.hierarchies.length === 1,  "26-letter chain: 1 hierarchy");
    assert(r2.body.hierarchies[0].root === "A", "26-letter chain: root A");
    assert(r2.body.hierarchies[0].depth === 26, "26-letter chain: depth 26", r2.body.hierarchies[0].depth, 26);

    // 9c: Disjoint single edges (13 trees)
    const disjoint = [];
    for (let i = 0; i < 26; i += 2) {
      disjoint.push(`${String.fromCharCode(65+i)}->${String.fromCharCode(65+i+1)}`);
    }
    const r3 = await post("/bfhl", { data: disjoint });
    assert(r3.body.hierarchies.length === 13, "13 disjoint trees", r3.body.hierarchies.length, 13);
    assert(r3.body.summary.total_trees === 13, "summary.total_trees = 13", r3.body.summary.total_trees, 13);

    // 9d: Only invalid entries (no tree built)
    const r4 = await post("/bfhl", { data: ["bad", "worse", "1->2"] });
    assertLength(r4.body.hierarchies,    0, "All-invalid: 0 hierarchies");
    assertLength(r4.body.invalid_entries, 3, "All-invalid: 3 invalid entries");

    // 9e: Empty array
    const r5 = await post("/bfhl", { data: [] });
    assertLength(r5.body.hierarchies,    0, "Empty array: 0 hierarchies");
    assertLength(r5.body.invalid_entries, 0, "Empty array: 0 invalid entries");
    assertLength(r5.body.duplicate_edges, 0, "Empty array: 0 duplicate edges");

    // 9f: Mixed valid + invalid + duplicates in same request
    const r6 = await post("/bfhl", {
      data: ["A->B", "A->B", "hello", "B->C", "1->2", "C->D", "X->Y"],
    });
    assertLength(r6.body.invalid_entries, 2, "Mixed: 2 invalid entries");
    assertLength(r6.body.duplicate_edges, 1, "Mixed: 1 duplicate edge");
    // Tree: A->B->C->D (depth 4) and X->Y (depth 2)
    assert(r6.body.summary.total_trees === 2, "Mixed: 2 trees", r6.body.summary.total_trees, 2);
    assert(r6.body.summary.largest_tree_root === "A", "Mixed: A is largest (depth 4)", r6.body.summary.largest_tree_root, "A");

    // 9g: Reverse order of edges (B->C before A->B)
    const r7 = await post("/bfhl", { data: ["B->C", "A->B"] });
    // A is still root because A has no parent
    assert(r7.body.hierarchies.length === 1, "Reverse-order edges: still 1 tree");
    assert(r7.body.hierarchies[0].root === "A", "Reverse-order: root still A");

    // 9h: Same source, multiple children
    const r8 = await post("/bfhl", { data: ["A->B", "A->C", "A->D", "A->E", "A->F"] });
    const h8 = r8.body.hierarchies[0];
    assert(h8.depth === 2, "Star topology: depth 2");
    assert(Object.keys(h8.tree.A).length === 5, "Star: 5 children of A", Object.keys(h8.tree.A).length, 5);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 10 — HTTP ERROR HANDLING
  // ══════════════════════════════════════════════════════════════
  section("SECTION 10 — HTTP Error Handling & Malformed Requests");
  {
    // 10a: GET /bfhl → 404
    const r1 = await get("/bfhl");
    assert(r1.status === 404, "GET /bfhl → 404 (method not allowed or not found)", r1.status, 404);

    // 10b: POST to unknown route
    const r2 = await post("/unknownroute", { data: [] });
    assert(r2.status === 404, "POST /unknownroute → 404", r2.status, 404);

    // 10c: Missing 'data' field → should not crash (graceful handling)
    const r3 = await post("/bfhl", {});
    assert(r3.status === 200, "Missing 'data' field: 200 (graceful)", r3.status, 200);
    assertLength(r3.body.hierarchies,    0, "Missing 'data': 0 hierarchies");
    assertLength(r3.body.invalid_entries, 0, "Missing 'data': 0 invalid entries");

    // 10d: 'data' is null
    const r4 = await post("/bfhl", { data: null });
    assert(r4.status === 200, "'data: null': 200 (graceful)", r4.status, 200);
    assertLength(r4.body.hierarchies, 0, "'data: null': 0 hierarchies");

    // 10e: 'data' is a string not array
    const r5 = await post("/bfhl", { data: "A->B" });
    assert(r5.status === 200, "'data' as string: 200 (graceful)", r5.status, 200);

    // 10f: 'data' is a number
    const r6 = await post("/bfhl", { data: 42 });
    assert(r6.status === 200, "'data' as number: 200 (graceful)", r6.status, 200);

    // 10g: Completely empty JSON body  {}  (Content-Type: application/json)
    const r7 = await post("/bfhl", {});
    assert(r7.status === 200, "Empty body {}: 200 (graceful)", r7.status, 200);

    // 10h: Malformed JSON body
    const r8 = await post("/bfhl", null, "not json at all {{{{");
    // Express should return 400
    assert([400, 500].includes(r8.status), "Malformed JSON: 400 or 500", r8.status);

    // 10i: GET / (health check)
    const r9 = await get("/");
    assert(r9.status === 200, "GET / (health): 200", r9.status, 200);
    assert(r9.body.status === "ok", "Health check body: status ok", r9.body.status, "ok");
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 11 — COMPLEX GRAPH SCENARIOS
  // ══════════════════════════════════════════════════════════════
  section("SECTION 11 — Complex Graph Scenarios");
  {
    // 11a: Diamond shape A->B, A->C, B->D, C->D (D's parent = B since B->D comes first)
    const r1 = await post("/bfhl", { data: ["A->B", "A->C", "B->D", "C->D"] });
    const h1 = r1.body.hierarchies[0];
    assert(h1.root === "A", "Diamond: root A");
    assert(h1.tree.A.B.D !== undefined, "Diamond: D under B (first parent)");
    // C should have no children (D was taken by B)
    assert(Object.keys(h1.tree.A.C).length === 0, "Diamond: C has no children (D taken)");
    assertLength(r1.body.hierarchies, 1, "Diamond: single tree");

    // 11b: Forest of 4 separate 2-level trees
    const r2 = await post("/bfhl", {
      data: ["A->B", "A->C", "D->E", "D->F", "G->H", "G->I", "J->K", "J->L"],
    });
    assert(r2.body.summary.total_trees === 4, "Forest: 4 trees", r2.body.summary.total_trees, 4);

    // 11c: Cycle embedded in a larger structure
    // X->A, A->B, B->C, C->A (cycle A->B->C->A with X as external root)
    const r3 = await post("/bfhl", { data: ["A->B", "B->C", "C->A", "X->Y"] });
    const cycleH = r3.body.hierarchies.find(h => h.has_cycle);
    const treeH  = r3.body.hierarchies.find(h => !h.has_cycle);
    assert(cycleH !== undefined, "Complex: cycle hierarchy found");
    assert(treeH  !== undefined, "Complex: tree hierarchy found");
    assert(treeH?.root === "X", "Complex: non-cycle tree has root X");
    assert(r3.body.summary.total_cycles === 1, "Complex: 1 cycle in summary");
    assert(r3.body.summary.total_trees  === 1, "Complex: 1 tree in summary");

    // 11d: Very deep tree (10 levels)
    const deepEdges = [];
    for (let i = 0; i < 10; i++) {
      deepEdges.push(`${String.fromCharCode(65+i)}->${String.fromCharCode(65+i+1)}`);
    }
    const r4 = await post("/bfhl", { data: deepEdges });
    assert(r4.body.hierarchies[0].depth === 11, "10-edge chain: depth 11", r4.body.hierarchies[0].depth, 11);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 12 — PERFORMANCE TEST
  // ══════════════════════════════════════════════════════════════
  section("SECTION 12 — Performance (50-node requirement)");
  {
    // 12a: 50 unique valid edges (large but manageable alphabet pairs + duplicates beyond 26)
    // Use A->B, A->C, ... with longer valid chains
    const bigInput = [];
    // Create a wide tree: A has 25 children B-Z
    for (let i = 1; i <= 25; i++) {
      bigInput.push(`A->${String.fromCharCode(65 + i)}`);
    }
    // Add 25 more invalid entries to stress the validator
    for (let i = 0; i < 25; i++) {
      bigInput.push(`invalid${i}`);
    }

    const start = Date.now();
    const rPerf = await post("/bfhl", { data: bigInput });
    const elapsed = Date.now() - start;

    assert(rPerf.status === 200,   "Perf: HTTP 200", rPerf.status);
    assert(elapsed < 3000, `Perf: responded in < 3s (actual: ${elapsed}ms)`, elapsed, "< 3000ms");
    assert(rPerf.body.invalid_entries.length === 25, "Perf: 25 invalid entries processed", rPerf.body.invalid_entries.length, 25);

    // 12b: 100 requests sequentially (simulated load)
    const loadStart = Date.now();
    for (let i = 0; i < 20; i++) {
      await post("/bfhl", { data: ["A->B", "B->C", "C->D"] });
    }
    const loadElapsed = Date.now() - loadStart;
    assert(loadElapsed < 5000, `Perf: 20 sequential requests in < 5s (actual: ${loadElapsed}ms)`, loadElapsed, "< 5000ms");
    console.log(`       20 sequential requests: ${loadElapsed}ms total (${Math.round(loadElapsed/20)}ms avg)`);
  }

  // ══════════════════════════════════════════════════════════════
  // SECTION 13 — SPECIAL CASES
  // ══════════════════════════════════════════════════════════════
  section("SECTION 13 — Special Cases & Regression");
  {
    // 13a: Idempotency — same request twice should return same result
    const input = { data: ["A->B", "B->C", "X->Y"] };
    const r1 = await post("/bfhl", input);
    const r2 = await post("/bfhl", input);
    assert(JSON.stringify(r1.body.hierarchies) === JSON.stringify(r2.body.hierarchies),
      "Idempotency: same hierarchies on repeated call");
    assert(JSON.stringify(r1.body.summary) === JSON.stringify(r2.body.summary),
      "Idempotency: same summary on repeated call");

    // 13b: Order of valid edges shouldn't change root identification
    const r3 = await post("/bfhl", { data: ["B->C", "A->B"] }); // reversed
    const r4 = await post("/bfhl", { data: ["A->B", "B->C"] }); // normal
    assert(r3.body.hierarchies[0].root === r4.body.hierarchies[0].root,
      "Root detection independent of edge order", r3.body.hierarchies[0].root, r4.body.hierarchies[0].root);

    // 13c: Single-letter roots using all 26 letters
    const singleLetterRoots = [];
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    // A->B, C->D, ..., Y->Z (13 pairs)
    for (let i = 0; i < 26; i += 2) {
      singleLetterRoots.push(`${letters[i]}->${letters[i+1]}`);
    }
    const r5 = await post("/bfhl", { data: singleLetterRoots });
    assert(r5.body.summary.total_trees === 13, "26 letters in 13 pairs → 13 trees", r5.body.summary.total_trees, 13);

    // 13d: Input with ONLY duplicate edges (no unique edges remain)
    const r6 = await post("/bfhl", { data: ["A->B", "A->B"] });
    // After dedup: only 1 edge A->B. Should build a tree.
    assertLength(r6.body.hierarchies, 1, "After dedup, still builds tree from 1 unique edge");
    assertLength(r6.body.duplicate_edges, 1, "1 duplicate edge recorded");

    // 13e: Input with duplicate AND invalid
    const r7 = await post("/bfhl", { data: ["A->B", "A->B", "bad", "bad"] });
    assertLength(r7.body.duplicate_edges,  1, "1 duplicate edge (A->B)");
    assertLength(r7.body.invalid_entries,  2, "2 invalid entries (both 'bad' instances)");
    assertLength(r7.body.hierarchies,      1, "Still 1 tree after all filtering");

    // 13f: Whitespace variants
    const r8 = await post("/bfhl", { data: [" A->B ", "\tC->D\t", "\n E->F \n"] });
    assertLength(r8.body.invalid_entries, 0, "Trimmed whitespace entries are valid");
    assert(r8.body.summary.total_trees === 3, "3 trees from trimmed entries", r8.body.summary.total_trees, 3);
  }

  // ══════════════════════════════════════════════════════════════
  // FINAL REPORT
  // ══════════════════════════════════════════════════════════════
  const total = passed + failed;
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  FINAL RESULTS`);
  console.log("═".repeat(60));
  console.log(`  Total:  ${total}`);
  console.log(`  Passed: ${passed} ✅`);
  console.log(`  Failed: ${failed} ❌`);
  console.log(`  Score:  ${((passed / total) * 100).toFixed(1)}%`);

  if (failures.length > 0) {
    console.log(`\n  Failed tests:`);
    for (const f of failures) {
      console.log(`    ❌ ${f.testName}`);
      if (f.expected !== undefined) console.log(`         Expected: ${JSON.stringify(f.expected)}`);
      if (f.got      !== undefined) console.log(`         Got:      ${JSON.stringify(f.got)}`);
    }
  }

  console.log("═".repeat(60) + "\n");

  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("\n❌ FATAL: Could not connect to server on port 5000.");
  console.error("   Make sure backend is running: cd backend && npm start");
  console.error("   " + err.message);
  process.exit(1);
});
