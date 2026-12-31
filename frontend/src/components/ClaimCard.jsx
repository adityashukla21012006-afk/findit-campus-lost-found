import React, { useState } from "react";

const STATUS_ACTIONS = {
  pending: ["approved", "rejected"],
  approved: ["returned"],
};

export function ClaimCard({ claim, isAdmin, busy, onReview }) {
  const [note, setNote] = useState(claim.review_note || "");
  const actions = isAdmin ? STATUS_ACTIONS[claim.status] || [] : [];

  return (
    <section className="card claim-card">
      <div className="claim-header">
        <h3>Claim #{claim.id}</h3>
        <span className={`badge claim-${claim.status}`}>{claim.status}</span>
      </div>
      <p className="claim-details">{claim.identifying_details}</p>
      <p className="muted">
        Item #{claim.item_id}
        {claim.review_note ? ` · ${claim.review_note}` : " · Awaiting administrator review"}
      </p>
      {actions.length > 0 && (
        <div className="claim-actions">
          <input
            aria-label={`Review note for claim ${claim.id}`}
            placeholder="Optional review note…"
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="action-row">
            {actions.map((status) => (
              <button
                key={status}
                type="button"
                className={status === "rejected" ? "secondary" : ""}
                disabled={busy}
                onClick={() => onReview(claim.id, status, note)}
              >
                Mark {status}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
