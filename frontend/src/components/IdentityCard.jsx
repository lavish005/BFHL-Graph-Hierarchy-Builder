/**
 * IdentityCard.jsx
 * Displays user identity fields from the response.
 */

import React from "react";

export default function IdentityCard({ data }) {
  const fields = [
    { label: "User ID",             value: data.user_id,              icon: "👤" },
    { label: "Email",               value: data.email_id,             icon: "✉️" },
    { label: "College Roll Number", value: data.college_roll_number,  icon: "🎓" },
  ];

  return (
    <div className="glass-card">
      <div className="section-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <h2>Identity</h2>
        <span className="section-badge badge-blue">Verified</span>
      </div>

      <div className="identity-card">
        {fields.map((f) => (
          <div key={f.label} className="identity-row">
            <div className="identity-field-label">
              <span style={{ marginRight: 6 }}>{f.icon}</span>
              {f.label}
            </div>
            <div className="identity-field-value">{f.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
