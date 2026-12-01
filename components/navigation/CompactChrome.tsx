"use client";

/** Sticky chrome with a token-sourced compact state after scroll. */

import { useEffect, useState, type ReactNode } from "react";

export function CompactChrome({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const threshold =
      Number.parseFloat(
        styles.getPropertyValue("--shell-compact-threshold").trim(),
      ) || 24;

    function update() {
      setCompact(window.scrollY > threshold);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div className="shell-sticky" data-compact={compact ? "true" : "false"}>
      {children}
    </div>
  );
}
