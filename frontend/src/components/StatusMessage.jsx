import React from "react";

export function StatusMessage({ message, tone = "info" }) {
  if (!message) {
    return null;
  }
  const role = tone === "error" ? "alert" : "status";
  return (
    <div role={role} className={`message ${tone}`}>
      {message}
    </div>
  );
}
