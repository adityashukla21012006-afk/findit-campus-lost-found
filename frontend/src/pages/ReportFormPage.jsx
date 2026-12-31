import React from "react";

import { CAMPUS_LOCATIONS, ITEM_CATEGORIES, todayIsoDate } from "../utils/constants";

export function ReportFormPage({ item, busy, onSubmit, onCancel }) {
  const isEditing = Boolean(item);

  function handleSubmit(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    onSubmit(payload, isEditing ? item.id : null);
  }

  return (
    <section className="form-card">
      <h1>{isEditing ? "Edit report" : "Report an item"}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Item name
          <input
            name="name"
            minLength={3}
            maxLength={100}
            defaultValue={item?.name || ""}
            required
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={item?.category || ITEM_CATEGORIES[0]}>
            {ITEM_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lost or found
          <select name="kind" defaultValue={item?.kind || "lost"}>
            <option value="lost">lost</option>
            <option value="found">found</option>
          </select>
        </label>
        <label>
          Location
          <input
            name="location"
            list="report-locations"
            minLength={2}
            maxLength={100}
            defaultValue={item?.location || ""}
            required
          />
          <datalist id="report-locations">
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
        </label>
        <label>
          Date
          <input
            name="event_date"
            type="date"
            max={todayIsoDate()}
            defaultValue={item?.event_date || todayIsoDate()}
            required
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            minLength={10}
            maxLength={2000}
            defaultValue={item?.description || ""}
            required
          />
        </label>
        <label>
          Private contact
          <input
            name="contact"
            minLength={3}
            maxLength={255}
            placeholder="Email or phone kept private from public listings"
            required
          />
        </label>
        <p className="muted">
          Keep personal contact details out of the public description.
          {isEditing ? " Re-enter the private contact to confirm updates." : ""}
        </p>
        <div className="action-row">
          <button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save report"}
          </button>
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
