import React from "react";

import { ClaimCard } from "../components/ClaimCard";

export function ClaimsPage({ claims, isAdmin, busy, onReview, onBackToAdmin }) {
  return (
    <>
      <div className="section-header">
        <div>
          <h1>{isAdmin ? "Review claims" : "My claims"}</h1>
          <p className="muted">
            {isAdmin
              ? "Verify ownership details before approving. Mark returned after handover."
              : "Track the status of your private ownership requests."}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="secondary" onClick={onBackToAdmin}>
            Back to dashboard
          </button>
        )}
      </div>

      {claims.length > 0 ? (
        <div className="stack">
          {claims.map((claim) => (
            <ClaimCard
              key={claim.id}
              claim={claim}
              isAdmin={isAdmin}
              busy={busy}
              onReview={onReview}
            />
          ))}
        </div>
      ) : (
        <section className="empty">No claims yet.</section>
      )}
    </>
  );
}
