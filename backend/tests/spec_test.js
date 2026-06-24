/**
 * spec_test.js - Tests the EXACT example from the challenge document
 */
const http = require("http");

function post(body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      { hostname: "localhost", port: 5000, path: "/bfhl", method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
      }
    );
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

let passed = 0, failed = 0;
function check(condition, label, got, expected) {
  if (condition) { console.log("  PASS:", label); passed++; }
  else           { console.log("  FAIL:", label, "\n    got:", JSON.stringify(got), "\n    expected:", JSON.stringify(expected)); failed++; }
}

async function run() {
  console.log("\n══════════════════════════════════════════════════");
  console.log("  SPEC DOCUMENT EXAMPLE — Exact Compliance Test  ");
  console.log("══════════════════════════════════════════════════");

  const r = await post({
    data: [
      "A->B", "A->C", "B->D", "C->E", "E->F",
      "X->Y", "Y->Z", "Z->X",
      "P->Q", "Q->R",
      "G->H", "G->H", "G->I",
      "hello", "1->2", "A->"
    ]
  });

  console.log("\n── Full Response ──");
  console.log(JSON.stringify(r.body, null, 2));

  const b = r.body;

  console.log("\n── Identity Fields ──");
  check(typeof b.user_id === "string" && b.user_id.length > 0, "user_id non-empty string");
  check(typeof b.email_id === "string" && b.email_id.includes("@"), "email_id has @");
  check(typeof b.college_roll_number === "string" && b.college_roll_number.length > 0, "college_roll_number non-empty");

  console.log("\n── invalid_entries ──");
  const sortedInv = [...b.invalid_entries].sort();
  check(sortedInv.length === 3, "3 invalid entries", sortedInv.length, 3);
  check(b.invalid_entries.includes("hello"), "hello in invalid_entries");
  check(b.invalid_entries.includes("1->2"), "1->2 in invalid_entries");
  check(b.invalid_entries.includes("A->"), "A-> in invalid_entries");

  console.log("\n── duplicate_edges ──");
  check(b.duplicate_edges.length === 1, "1 duplicate edge", b.duplicate_edges.length, 1);
  check(b.duplicate_edges.includes("G->H"), "G->H in duplicate_edges");

  console.log("\n── hierarchies count ──");
  check(b.hierarchies.length === 4, "4 hierarchies total", b.hierarchies.length, 4);

  const hA = b.hierarchies.find(h => h.root === "A");
  const hX = b.hierarchies.find(h => h.root === "X");
  const hP = b.hierarchies.find(h => h.root === "P");
  const hG = b.hierarchies.find(h => h.root === "G");

  console.log("\n── Tree A ──");
  check(hA !== undefined, "Tree A exists");
  check(hA?.depth === 4, "Tree A depth = 4", hA?.depth, 4);
  check(!("has_cycle" in (hA || {})), "Tree A has NO has_cycle field (must be absent)", Object.keys(hA || {}));
  const expectedA = { A: { B: { D: {} }, C: { E: { F: {} } } } };
  check(JSON.stringify(hA?.tree) === JSON.stringify(expectedA), "Tree A structure correct", hA?.tree, expectedA);

  console.log("\n── Cycle X ──");
  check(hX !== undefined, "Cycle X exists");
  check(hX?.has_cycle === true, "Cycle X has_cycle = true", hX?.has_cycle, true);
  check(!("depth" in (hX || {})), "Cycle X has NO depth field (must be absent)", Object.keys(hX || {}));
  check(JSON.stringify(hX?.tree) === "{}", "Cycle X tree = {}", hX?.tree);

  console.log("\n── Tree P ──");
  check(hP !== undefined, "Tree P exists");
  check(hP?.depth === 3, "Tree P depth = 3", hP?.depth, 3);
  check(!("has_cycle" in (hP || {})), "Tree P has NO has_cycle field (must be absent)");
  const expectedP = { P: { Q: { R: {} } } };
  check(JSON.stringify(hP?.tree) === JSON.stringify(expectedP), "Tree P structure correct", hP?.tree, expectedP);

  console.log("\n── Tree G ──");
  check(hG !== undefined, "Tree G exists");
  check(hG?.depth === 2, "Tree G depth = 2", hG?.depth, 2);
  check(!("has_cycle" in (hG || {})), "Tree G has NO has_cycle field (must be absent)");
  const expectedG = { G: { H: {}, I: {} } };
  check(JSON.stringify(hG?.tree) === JSON.stringify(expectedG), "Tree G structure correct", hG?.tree, expectedG);

  console.log("\n── Summary ──");
  check(b.summary.total_trees === 3, "total_trees = 3", b.summary.total_trees, 3);
  check(b.summary.total_cycles === 1, "total_cycles = 1", b.summary.total_cycles, 1);
  check(b.summary.largest_tree_root === "A", "largest_tree_root = A", b.summary.largest_tree_root, "A");

  console.log("\n══════════════════════════════════════════════════");
  console.log("  Results:", passed, "passed,", failed, "failed");
  console.log("══════════════════════════════════════════════════\n");

  if (failed > 0) process.exit(1);
}

run().catch(err => { console.error("Cannot connect to server:", err.message); process.exit(1); });
