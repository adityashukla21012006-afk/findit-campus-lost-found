import React from "react";

import { FilterBar } from "../components/FilterBar";
import { ItemCard } from "../components/ItemCard";

export function BrowsePage({
  mode,
  items,
  user,
  filters,
  onFilterChange,
  onSelectItem,
  onReportClick,
}) {
  const isMyReports = mode === "reports";
  const visibleItems = isMyReports
    ? items.filter((item) => item.owner_id === user?.id)
    : items;

  return (
    <>
      <h1>{isMyReports ? "My reports" : "A little less lost. A lot more found."}</h1>
      <p className="lead">Report, discover and recover your campus belongings.</p>

      <section className="hero">
        <h2>
          Lost it? Found it?
          <br />
          You&apos;re in the right place.
        </h2>
        <p>Submit a report with location and date details so others can match and recover it.</p>
        <button type="button" onClick={onReportClick}>
          Report an item →
        </button>
      </section>

      {!isMyReports && <FilterBar filters={filters} onChange={onFilterChange} />}

      {visibleItems.length > 0 ? (
        <div className="cards">
          {visibleItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
          ))}
        </div>
      ) : (
        <section className="empty">
          {isMyReports
            ? "You have not submitted any reports yet."
            : "No matching reports found. Try adjusting filters or create a report."}
        </section>
      )}
    </>
  );
}
