"use client";

import { Suspense } from "react";

import { PrototypeAccessSwitcher } from "./PrototypeAccessSwitcher";

export function PrototypeChrome() {
  return (
    <Suspense fallback={null}>
      <PrototypeAccessSwitcher />
    </Suspense>
  );
}
