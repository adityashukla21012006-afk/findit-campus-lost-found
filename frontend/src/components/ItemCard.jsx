import React from "react";
import { MapPin, Calendar } from "lucide-react";

export function ItemCard({ item, onSelect }) {
  return (
    <button type="button" className="card item-card" onClick={() => onSelect(item)}>
      <span className={`badge ${item.kind}`}>
        {item.kind} · {item.status}
      </span>
      <h3>{item.name}</h3>
      <p className="card-meta">
        <MapPin size={14} />
        {item.location}
      </p>
      <small className="card-meta">
        <Calendar size={13} />
        {item.category} · {item.event_date}
      </small>
    </button>
  );
}
