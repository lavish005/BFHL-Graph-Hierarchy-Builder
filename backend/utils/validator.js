/**
 * validator.js
 * Validates edge entries of the form "X->Y"
 * Rules:
 *  - Must be exactly "X->Y" after trimming
 *  - X and Y must each be a single uppercase letter A-Z
 *  - Self-loops (X->X) are invalid
 */

const EDGE_REGEX = /^([A-Z])->([A-Z])$/;

/**
 * Validates a single entry string.
 * @param {string} raw - Raw string from the input array
 * @returns {{ valid: boolean, entry: string, from: string|null, to: string|null }}
 */
function validateEntry(raw) {
  const entry = typeof raw === "string" ? raw.trim() : "";

  if (!entry) {
    return { valid: false, entry: raw, from: null, to: null };
  }

  const match = entry.match(EDGE_REGEX);

  if (!match) {
    return { valid: false, entry, from: null, to: null };
  }

  const [, from, to] = match;

  // Self-loop check
  if (from === to) {
    return { valid: false, entry, from: null, to: null };
  }

  return { valid: true, entry, from, to };
}

/**
 * Processes the full data array:
 *  - Validates each entry
 *  - Detects and removes duplicates
 *  - Collects invalid entries
 * @param {string[]} data
 * @returns {{
 *   validEdges: Array<{from: string, to: string}>,
 *   invalidEntries: string[],
 *   duplicateEdges: string[]
 * }}
 */
function processEntries(data) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const validEdges = [];
  const seenEdges = new Set();
  const duplicatesTracked = new Set();

  if (!Array.isArray(data)) {
    return { validEdges: [], invalidEntries: [], duplicateEdges: [] };
  }

  for (const raw of data) {
    const result = validateEntry(raw);

    if (!result.valid) {
      // Avoid storing identical invalid entries more than once (keep them all)
      invalidEntries.push(result.entry !== undefined ? result.entry : raw);
      continue;
    }

    const edgeKey = result.entry; // e.g. "A->B"

    if (seenEdges.has(edgeKey)) {
      // Track duplicate only once per unique duplicate edge
      if (!duplicatesTracked.has(edgeKey)) {
        duplicateEdges.push(edgeKey);
        duplicatesTracked.add(edgeKey);
      }
      // Skip - use only first occurrence
      continue;
    }

    seenEdges.add(edgeKey);
    validEdges.push({ from: result.from, to: result.to, edge: edgeKey });
  }

  return { validEdges, invalidEntries, duplicateEdges };
}

module.exports = { validateEntry, processEntries };
