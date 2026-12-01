"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type CommandPaletteProps = {
  triggerClassName?: string;
  /** Storefront hides the visible trigger; Cmd/Ctrl+K remains available. */
  showTrigger?: boolean;
};

function PaletteLoading() {
  const tPalette = useTranslations("Navigation.palette");

  return (
    <DialogContent showCloseButton={false} aria-busy="true">
      <div className="flex flex-col gap-3">
        <DialogTitle className="text-base">{tPalette("title")}</DialogTitle>
        <DialogDescription role="status" aria-live="polite">
          {tPalette("loading")}
        </DialogDescription>
        <DialogClose
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-11!"
              aria-label={tPalette("close")}
            />
          }
        >
          <XIcon aria-hidden="true" />
        </DialogClose>
      </div>
    </DialogContent>
  );
}

const CommandPalettePanel = dynamic(() => import("./CommandPalettePanel"), {
  ssr: false,
  loading: () => <PaletteLoading />,
});

/**
 * Dialog entry point. Base UI owns focus trapping and restoration; the wrapper
 * only records the element that had focus before opening so keyboard-only entry
 * returns focus to the right place.
 */
export function CommandPalette({ triggerClassName, showTrigger = true }: CommandPaletteProps) {
  const tShell = useTranslations("Navigation.shell");
  const tPalette = useTranslations("Navigation.palette");
  const generatedId = useId();
  const triggerId = `command-palette-trigger-${generatedId.replace(/:/g, "")}`;
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelReady, setPanelReady] = useState(false);
  const [queuedQuery, setQueuedQuery] = useState("");
  const [openSession, setOpenSession] = useState(0);

  const handleOpenChange = useCallback((next: boolean) => {
    if (next && typeof document !== "undefined") {
      const active = document.activeElement;
      previouslyFocusedRef.current = active instanceof HTMLElement ? active : null;
    }
    setOpen(next);
    if (next) {
      setMounted(true);
      setPanelReady(false);
      setQueuedQuery("");
      setOpenSession((current) => current + 1);
      return;
    }
    setQueuedQuery("");
  }, []);

  const handlePanelReady = useCallback(() => {
    setPanelReady(true);
  }, []);

  const handleQueryConsumed = useCallback(() => {
    setQueuedQuery("");
  }, []);

  const handleClose = useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        !document.hasFocus() ||
        !(target instanceof Node) ||
        !document.body.contains(target)
      ) {
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        handleOpenChange(!open);
        return;
      }

      if (!open || panelReady || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
        return;
      }
      if (event.key === "Backspace") {
        event.preventDefault();
        setQueuedQuery((current) => current.slice(0, -1));
        return;
      }
      if (event.key.length === 1) {
        event.preventDefault();
        setQueuedQuery((current) => current + event.key);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleOpenChange, open, panelReady]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} triggerId={triggerId}>
      {showTrigger ? (
        <DialogTrigger
          id={triggerId}
          render={
            <Button
              variant="outline"
              size="sm"
              className={cn("min-h-11 gap-2", triggerClassName)}
              aria-label={tShell("openPalette")}
              aria-keyshortcuts="Meta+K Control+K"
            />
          }
        >
          <SearchIcon aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{tPalette("trigger")}</span>
        </DialogTrigger>
      ) : null}
      {mounted && open ? (
        <CommandPalettePanel
          key={openSession}
          queuedQuery={queuedQuery}
          onReady={handlePanelReady}
          onQueryConsumed={handleQueryConsumed}
          onClose={handleClose}
          finalFocusRef={previouslyFocusedRef}
        />
      ) : null}
    </Dialog>
  );
}
