"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import type { SearchAutocompleteLabels } from "./SearchAutocomplete";

// Loaded on first tap only — keeps the dialog chunk out of the mobile header.
const MobileSearchSheet = lazy(() => import("./MobileSearchSheet"));

export type MobileSearchLabels = SearchAutocompleteLabels & {
  open: string;
  close: string;
  title: string;
};

export type MobileSearchProps = {
  locale: Locale;
  labels: MobileSearchLabels;
};

/** Compact search trigger for the mobile app bar; the sheet loads on demand. */
export default function MobileSearch({ locale, labels }: MobileSearchProps) {
  const [open, setOpen] = useState(false);
  const [sheetLoaded, setSheetLoaded] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const handleOpen = () => {
    setSheetLoaded(true);
    setOpen(true);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        aria-label={labels.open}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex size-11 items-center justify-center rounded-md transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden"
      >
        <SearchIcon aria-hidden="true" className="size-5" />
      </button>

      {sheetLoaded ? (
        <Suspense fallback={null}>
          <MobileSearchSheet
            locale={locale}
            labels={labels}
            open={open}
            onOpenChange={setOpen}
            finalFocusRef={triggerRef}
          />
        </Suspense>
      ) : null}
    </>
  );
}
