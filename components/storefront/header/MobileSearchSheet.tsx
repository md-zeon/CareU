"use client";

import type { RefObject } from "react";
import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchAutocomplete } from "./SearchAutocomplete";
import type { MobileSearchProps } from "./MobileSearch";

export type MobileSearchSheetProps = MobileSearchProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocusRef: RefObject<HTMLElement | null>;
};

/** Full-screen mobile search surface with a visible close control. */
export default function MobileSearchSheet({
  locale,
  labels,
  open,
  onOpenChange,
  finalFocusRef,
}: MobileSearchSheetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        initialFocus={false}
        finalFocus={finalFocusRef}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 gap-0 rounded-none p-0 data-open:zoom-in-100 data-closed:zoom-out-100"
      >
        <div className="flex h-dvh min-h-0 flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3">
            <DialogTitle className="text-base">{labels.title}</DialogTitle>
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-11!"
                  aria-label={labels.close}
                />
              }
            >
              <XIcon aria-hidden="true" />
            </DialogClose>
          </header>

          <div className="overlay-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <SearchAutocomplete
              locale={locale}
              labels={labels}
              idPrefix="mobile-search"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
