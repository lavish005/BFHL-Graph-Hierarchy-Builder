/**
 * routes/bfhl.js
 * Defines the POST /bfhl route.
 */

const express = require("express");
const router = express.Router();
const { handleBfhl } = require("../controllers/bfhlController");

/**
 * POST /bfhl
 * Body: { data: string[] }
 */
router.post("/", handleBfhl);

module.exports = router;
