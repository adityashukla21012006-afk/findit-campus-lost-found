import React from "react";
import { Sparkles } from "lucide-react";

export function ItemDetailPage({
  item,
  user,
  matches,
  busy,
  onEdit,
  onDelete,
  onSubmitClaim,
  onSelectMatch,
  onRequireLogin,
  onBack,
}) {
  const canManage = user && (user.role === "admin" || (item.owner_id === user.id && item.status === "active"));
  const isOwner = user && item.owner_id === user.id;
  const canClaim = item.kind === "found" && item.status === "active" && !isOwner;

  function handleClaimSubmit(event) {
    event.preventDefault();
    const details = new FormData(event.currentTarget).get("details");
    onSubmitClaim(item.id, details);
  }

  return (
    <section className="form-card detail-card">
      <div className="detail-top">
        <span className={`badge ${item.kind}`}>
          {item.kind} · {item.status}
        </span>
        <button type="button" className="secondary small-btn" onClick={onBack}>
          Back to listings
        </button>
      </div>

      <h1>{item.name}</h1>
      <p>{item.description}</p>
      <p className="muted">
        {item.category} · {item.location} · {item.event_date}
      </p>

      {canManage && (
        <div className="action-row">
          <button type="button" onClick={onEdit} disabled={busy}>
            Edit report
          </button>
          <button type="button" className="secondary" onClick={onDelete} disabled={busy}>
            Delete report
          </button>
        </div>
      )}

      {canClaim && (
        <div className="claim-box">
          {user ? (
            <form onSubmit={handleClaimSubmit}>
              <label>
                Private identifying details
                <textarea
                  name="details"
                  minLength={20}
                  maxLength={2000}
                  placeholder="Describe a unique mark or detail only the owner would know."
                  required
                />
              </label>
              <p className="muted">Only you and administrators can view this claim.</p>
              <button type="submit" disabled={busy}>
                {busy ? "Submitting…" : "Submit claim"}
              </button>
            </form>
          ) : (
            <button type="button" onClick={onRequireLogin}>
              Sign in to submit a claim
            </button>
          )}
        </div>
      )}

      {item.kind === "lost" && matches.length > 0 && (
        <div className="matches-section">
          <h2>
            <Sparkles size={18} /> Potential matches
          </h2>
          {matches.map((match) => (
            <button
              type="button"
              className="card item-card"
              key={match.item.id}
              onClick={() => onSelectMatch(match.item)}
            >
              <strong>
                {match.item.name} · {match.score}%
              </strong>
              <p>{match.reasons.join(" · ")}</p>
              <small>Suggestions based on text, category, location and date similarity.</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
