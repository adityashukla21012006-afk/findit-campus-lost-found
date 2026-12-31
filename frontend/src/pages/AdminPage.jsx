import React from "react";

import { formatStatLabel } from "../utils/constants";

export function AdminPage({ stats, users, items, busy, onReviewClaims, onSelectItem, onDeleteItem }) {
  return (
    <>
      <div className="section-header">
        <div>
          <h1>Administrator dashboard</h1>
          <p className="muted">Monitor reports, registered users and claim verification.</p>
        </div>
        <button type="button" onClick={onReviewClaims} disabled={busy}>
          Review claims
        </button>
      </div>

      {stats && (
        <div className="stats-grid">
          {Object.entries(stats).map(([key, value]) => (
            <section className="card stat-card" key={key}>
              <h3>{formatStatLabel(key)}</h3>
              <strong className="stat-value">{value}</strong>
            </section>
          ))}
        </div>
      )}

      <h2>Campus users</h2>
      {users.length > 0 ? (
        <div className="cards">
          {users.map((entry) => (
            <section className="card" key={entry.id}>
              <h3>{entry.display_name}</h3>
              <small className="badge">{entry.role}</small>
            </section>
          ))}
        </div>
      ) : (
        <section className="empty">No users found.</section>
      )}

      <h2>All reports</h2>
      {items.length > 0 ? (
        <div className="stack">
          {items.map((item) => (
            <section className="card admin-item-row" key={item.id}>
              <div>
                <h3>{item.name}</h3>
                <small className="muted">
                  {item.kind} · {item.status} · {item.location} · {item.event_date}
                </small>
              </div>
              <div className="action-row">
                <button type="button" className="secondary small-btn" onClick={() => onSelectItem(item)}>
                  View
                </button>
                <button
                  type="button"
                  className="secondary small-btn"
                  disabled={busy}
                  onClick={() => onDeleteItem(item.id)}
                >
                  Delete
                </button>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="empty">No reports found.</section>
      )}
    </>
  );
}
