"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useSyncExternalStore } from "react";
import { SearchIcon, XIcon } from "lucide-react";

import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Locale } from "@/lib/i18n/routing";
import { withLocale } from "@/lib/i18n/url";
import { getSearchSuggestions } from "@/lib/mock/browse";
import {
  getNavigationConfig,
  getServerNavigationConfig,
  subscribeNavigationConfig,
} from "@/lib/navigation/bridge";
import {
  buildPaletteResults,
  buildPaletteSearchHref,
  type PalettePersona,
  type PaletteResult,
  type PaletteSearchSource,
} from "@/lib/navigation/palette";
import type { NavigationLabelDescriptor } from "@/lib/navigation/types";
import { prototypeJourneyShortcuts } from "@/lib/prototype/config";
import { usePrototypeSession } from "@/lib/prototype/session";
import { cn } from "@/lib/utils";

import { NavLabel } from "./NavLabel";

export type CommandPalettePanelProps = {
  queuedQuery: string;
  onReady: () => void;
  onQueryConsumed: () => void;
  onClose: () => void;
  finalFocusRef: RefObject<HTMLElement | null>;
};

function optionDomId(item: PaletteResult): string {
  return `command-palette-option-${item.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

/** Lazy loaded dialog body. Base UI owns focus trapping and restore. */
export default function CommandPalettePanel({
  queuedQuery,
  onReady,
  onQueryConsumed,
  onClose,
  finalFocusRef,
}: CommandPalettePanelProps) {
  const t = useTranslations();
  const tPalette = useTranslations("Navigation.palette");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { activePersona } = usePrototypeSession();
  const config = useSyncExternalStore(
    subscribeNavigationConfig,
    getNavigationConfig,
    getServerNavigationConfig,
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    onReady();
  }, [onReady]);

  useEffect(() => {
    if (!queuedQuery) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery((current) => current || queuedQuery);
    setActiveIndex(0);
    onQueryConsumed();
  }, [queuedQuery, onQueryConsumed]);

  const persona = useMemo<PalettePersona>(
    () => ({
      id: activePersona.id,
      mockPersonaId: activePersona.mockPersonaId,
      platformRole: activePersona.platformRole,
      journeyScope: activePersona.journeyScope,
    }),
    [
      activePersona.id,
      activePersona.mockPersonaId,
      activePersona.platformRole,
      activePersona.journeyScope,
    ],
  );

  const resolveLabelText = useMemo(
    () =>
      (descriptor: NavigationLabelDescriptor): string => {
        if (descriptor.kind === "literal") {
          return locale === "bn" ? descriptor.bn : descriptor.en;
        }
        return t(descriptor.key);
      },
    [locale, t],
  );

  const searchSource = useCallback<PaletteSearchSource>(
    (value, limit, minimumLength) => {
      void attempt;
      return getSearchSuggestions(value, limit, minimumLength);
    },
    [attempt],
  );

  const results = useMemo(
    () =>
      buildPaletteResults({
        query,
        locale,
        persona,
        config,
        shortcuts: prototypeJourneyShortcuts,
        search: searchSource,
        resolveLabelText,
      }),
    [query, locale, persona, config, searchSource, resolveLabelText],
  );

  const activeIndexSafe = results.items.length
    ? Math.min(activeIndex, results.items.length - 1)
    : 0;
  const activeItem = results.items[activeIndexSafe];
  const fullSearchHref = buildPaletteSearchHref(locale, query);
  const announcedCount = results.failed ? 0 : results.total;

  function openResult(item: PaletteResult) {
    router.push(withLocale(locale, item.href));
    onClose();
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.items.length > 0) {
        setActiveIndex((current) => (current + 1) % results.items.length);
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.items.length > 0) {
        setActiveIndex(
          (current) => (current - 1 + results.items.length) % results.items.length,
        );
      }
      return;
    }
    if (event.key === "Enter" && activeItem) {
      event.preventDefault();
      openResult(activeItem);
    }
  }

  return (
    <DialogContent
      showCloseButton={false}
      initialFocus={(openType) =>
        openType === "touch" ? true : (inputRef.current ?? true)
      }
      finalFocus={finalFocusRef}
      className="max-h-dvh gap-0 overflow-hidden p-0 sm:max-w-2xl"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex flex-col gap-1">
          <DialogTitle className="text-base">{tPalette("title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {tPalette("shortcutHint")}
          </DialogDescription>
        </div>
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

      <div className="px-4 py-3">
        <label className="sr-only" htmlFor="command-palette-input">
          {tPalette("title")}
        </label>
        <Input
          id="command-palette-input"
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={tPalette("placeholder")}
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-controls="command-palette-results"
          aria-expanded="true"
          aria-activedescendant={activeItem ? optionDomId(activeItem) : undefined}
          autoComplete="off"
        />
      </div>

      <p className="px-4 pb-2 text-xs text-muted-foreground" role="status" aria-live="polite">
        {tPalette("resultCount", { count: announcedCount })}
      </p>

      <div
        id="command-palette-results"
        className="overlay-scroll max-h-dvh overflow-y-auto border-t border-border px-2 pb-3"
      >
        {results.failed ? (
          <div className="flex flex-col gap-3 px-2 py-6" role="alert">
            <h3 className="font-medium text-foreground">{tPalette("failureTitle")}</h3>
            <p className="text-sm text-muted-foreground">{tPalette("failureBody")}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setActiveIndex(0);
                  setAttempt((current) => current + 1);
                }}
              >
                {tPalette("retry")}
              </Button>
              <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={fullSearchHref}>
                {tPalette("fullSearch")}
              </Link>
            </div>
          </div>
        ) : results.total === 0 ? (
          <div className="flex flex-col gap-3 px-2 py-6">
            <h3 className="font-medium text-foreground">{tPalette("emptyTitle")}</h3>
            <p className="text-sm text-muted-foreground">
              {query.trim().length === 0 ? tPalette("shortcutHint") : tPalette("emptyBody")}
            </p>
            <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={fullSearchHref}>
              {tPalette("fullSearch")}
            </Link>
          </div>
        ) : (
          <div role="listbox" aria-label={tPalette("title")} className="py-1">
            {results.groups.map((group) => (
              <section
                key={group.id}
                role="group"
                aria-labelledby={`command-palette-group-${group.id}`}
              >
                <h3
                  id={`command-palette-group-${group.id}`}
                  className="px-2 py-2 text-micro font-semibold tracking-label text-muted-foreground uppercase"
                >
                  <NavLabel descriptor={group.labelDescriptor} />
                </h3>
                <ul role="none">
                  {group.items.map((item) => {
                    const index = results.items.indexOf(item);
                    const selected = index === activeIndexSafe;
                    return (
                      <li key={item.id} role="none">
                        <Link
                          id={optionDomId(item)}
                          role="option"
                          aria-selected={selected}
                          href={withLocale(locale, item.href)}
                          onClick={(event) => {
                            if (
                              event.button === 0 &&
                              !event.metaKey &&
                              !event.ctrlKey &&
                              !event.shiftKey &&
                              !event.altKey
                            ) {
                              event.preventDefault();
                              openResult(item);
                            }
                          }}
                          className={cn(
                            "flex min-h-11 items-center justify-between gap-3 rounded-md px-3 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                            selected && "bg-accent text-accent-foreground",
                          )}
                        >
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="truncate font-medium">
                              <NavLabel descriptor={item.labelDescriptor} />
                            </span>
                            {item.secondaryLabel ? (
                              <span className="truncate text-xs text-muted-foreground">
                                {item.secondaryLabel}
                              </span>
                            ) : null}
                          </span>
                          {item.groupId === "paletteCatalogue" ? (
                            <SearchIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </DialogContent>
  );
}
