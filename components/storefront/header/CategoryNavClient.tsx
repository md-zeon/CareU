"use client";

/** Click-first category triggers with keyboard close and focus return. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/routing";
import { STOREFRONT_MEGA_MENU_SURFACES } from "@/lib/navigation/surfaces.ts";
import type {
  NavigationLabelDescriptor,
  ResolvedNavigation,
} from "@/lib/navigation/types.ts";

import { NavigationIcon } from "@/components/navigation/NavigationIcon";
import { NavLabel } from "@/components/navigation/NavLabel";
import { ShellNavigation } from "@/components/navigation/ShellNavigation";

export type CategoryTrigger = {
  id: string;
  href: string;
  label: { en: string; bn: string };
  hasPanel: boolean;
};

type CategoryNavClientProps = {
  locale: Locale;
  categories: CategoryTrigger[];
  panels: Record<string, ReactNode>;
  navigationLabel: string;
};

function triggerId(categoryId: string) {
  return `mega-menu-trigger-${categoryId}`;
}

function panelId(categoryId: string) {
  return `mega-menu-panel-${categoryId}`;
}

function descriptorFor(
  navigation: ResolvedNavigation,
  category: CategoryTrigger,
): NavigationLabelDescriptor | null {
  const item = navigation.items.find((candidate) => candidate.href === category.href);
  return item?.labelDescriptor ?? null;
}

export default function CategoryNavClient({
  locale,
  categories,
  panels,
  navigationLabel,
}: CategoryNavClientProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!openId) return;
    const activeId = openId;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpenId(null);
      triggerRefs.current[activeId]?.focus();
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) {
        setOpenId(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [openId]);

  function renderCategories(navigation: ResolvedNavigation) {
    return (
      <nav
        ref={navRef}
        aria-label={navigationLabel}
        className="relative hidden border-t bg-background lg:block"
      >
        <div className="mx-auto max-w-360 px-4 sm:px-6 lg:px-8">
          <ul className="flex items-stretch gap-1">
            {categories.map((category) => {
              const descriptor = descriptorFor(navigation, category);
              if (!descriptor) return null;

              const expanded = openId === category.id;
              const id = triggerId(category.id);

              return (
                <li key={category.id} className="static">
                  {category.hasPanel ? (
                    <>
                      <button
                        ref={(node) => {
                          triggerRefs.current[category.id] = node;
                        }}
                        id={id}
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panelId(category.id)}
                        onClick={() => setOpenId(expanded ? null : category.id)}
                        className="flex h-full items-center gap-1 rounded-md px-3 py-2.5 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted"
                      >
                        <NavLabel descriptor={descriptor} />
                        <NavigationIcon name="chevronDown" className="size-3.5 text-muted-foreground" />
                      </button>
                      <div
                        id={panelId(category.id)}
                        aria-labelledby={id}
                        hidden={!expanded}
                        className="absolute inset-x-0 top-full z-50"
                      >
                        {panels[category.id]}
                      </div>
                    </>
                  ) : (
                    <span className="flex h-full items-center px-3 py-2.5 text-sm font-medium">
                      <NavLabel descriptor={descriptor} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    );
  }

  return (
    <ShellNavigation
      area="storefront"
      locale={locale}
      surfaces={STOREFRONT_MEGA_MENU_SURFACES}
      fallback={renderCategories}
    >
      {renderCategories}
    </ShellNavigation>
  );
}
