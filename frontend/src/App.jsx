/**
 * App.jsx
 * Root application component.
 * Layout: two-column (input left, results right) on desktop, stacked on mobile.
 */

import React, { useState } from "react";
import axios from "axios";
import InputPanel from "./components/InputPanel";
import ResultsPanel from "./components/ResultsPanel";

// Base URL for API - use env var for production, default to relative path (proxied in dev)
const API_BASE = import.meta.env.VITE_API_URL || "";

export default function App() {
  const [inputText, setInputText] = useState("");
  const [result, setResult]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);

  async function handleSubmit() {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    // Convert textarea lines to array, trim each line, filter empties
    const data = trimmed
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.post(`${API_BASE}/bfhl`, { data });
      setResult(response.data);
    } catch (err) {
      if (err.response) {
        setError(`Server error ${err.response.status}: ${err.response.data?.error || "Unknown error"}`);
      } else if (err.request) {
        setError("Cannot reach the server. Make sure the backend is running on port 5000.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  // Allow Ctrl+Enter to submit
  function handleKeyDown(e) {
    if (e.ctrlKey && e.key === "Enter") {
      handleSubmit();
    }
  }

  return (
    <div className="app-wrapper" onKeyDown={handleKeyDown}>
      {/* ── Header ── */}
      <header className="header">
        <div className="header-badge">
          <span className="header-badge-dot" />
          REST API · Graph Engine
        </div>
        <h1>BFHL Graph Hierarchy Builder</h1>
        <p>
          Enter directed graph edges to build tree hierarchies, detect cycles,
          and validate edge formats — all in real time.
        </p>
      </header>

      {/* ── Two-column layout ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 420px) minmax(0, 1fr)",
          gap: 24,
          alignItems: "start",
        }}
        id="main-layout"
      >
        {/* Left: Input */}
        <div style={{ position: "sticky", top: 24 }}>
          <InputPanel
            value={inputText}
            onChange={setInputText}
            onSubmit={handleSubmit}
            loading={loading}
          />

          {/* Error banner inside left panel */}
          {error && (
            <div className="error-banner" role="alert">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{ flexShrink: 0, marginTop: 1 }}
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div>
                <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: 2 }}>Request Failed</div>
                <div style={{ fontSize: "13px", opacity: 0.85 }}>{error}</div>
              </div>
            </div>
          )}

          {/* Keyboard hint */}
          <div
            style={{
              textAlign: "center",
              marginTop: 12,
              fontSize: "12px",
              color: "var(--text-muted)",
            }}
          >
            Press <kbd style={{ padding: "1px 5px", borderRadius: 4, border: "1px solid var(--border-subtle)", fontFamily: "var(--font-mono)", fontSize: "11px" }}>Ctrl</kbd>{" "}
            +{" "}
            <kbd style={{ padding: "1px 5px", borderRadius: 4, border: "1px solid var(--border-subtle)", fontFamily: "var(--font-mono)", fontSize: "11px" }}>Enter</kbd>
            {" "}to submit
          </div>
        </div>

        {/* Right: Results */}
        <div>
          <ResultsPanel result={result} />
        </div>
      </div>

      {/* ── Responsive: stack on mobile ── */}
      <style>{`
        @media (max-width: 768px) {
          #main-layout {
            grid-template-columns: 1fr !important;
          }
          #main-layout > div:first-child {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
}
