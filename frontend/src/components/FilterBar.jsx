import React from "react";

import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from "../utils/constants";

export function FilterBar({ filters, onChange }) {
  return (
    <div className="filters">
      <input
        aria-label="Search items"
        placeholder="Search item names…"
        value={filters.q}
        maxLength={100}
        onChange={(event) => onChange({ ...filters, q: event.target.value })}
      />
      <select
        aria-label="Report type"
        value={filters.kind}
        onChange={(event) => onChange({ ...filters, kind: event.target.value })}
      >
        <option value="">Lost &amp; found</option>
        <option value="lost">Lost</option>
        <option value="found">Found</option>
      </select>
      <select
        aria-label="Category"
        value={filters.category}
        onChange={(event) => onChange({ ...filters, category: event.target.value })}
      >
        <option value="">All categories</option>
        {ITEM_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
      <input
        aria-label="Location"
        list="campus-locations"
        placeholder="Filter by location…"
        maxLength={100}
        value={filters.location}
        onChange={(event) => onChange({ ...filters, location: event.target.value })}
      />
      <datalist id="campus-locations">
        {CAMPUS_LOCATIONS.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>
    </div>
  );
}
