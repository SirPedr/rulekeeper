import type { ReactNode } from "react";
import "./status-message.css";

/** One line about what is happening. `live` announces it to screen readers as it changes. */
export function StatusMessage({ live, children }: { live?: boolean; children: ReactNode }) {
  return (
    <p className="status-message" role={live ? "status" : undefined}>
      {children}
    </p>
  );
}
