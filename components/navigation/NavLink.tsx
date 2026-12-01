"use client";

import Link from "next/link";

import { withLocale } from "@/lib/i18n/url";
import type { Locale } from "@/lib/i18n/routing";
import type { ResolvedNavItem } from "@/lib/navigation/types";
import { cn } from "@/lib/utils";
import { NavLabel } from "./NavLabel";
import { NavigationIcon } from "./NavigationIcon";

export type NavLinkProps = {
  item: ResolvedNavItem;
  locale: Locale;
  className?: string;
  activeClassName?: string;
  parentClassName?: string;
  showIcon?: boolean;
  iconClassName?: string;
  labelClassName?: string;
  onNavigate?: () => void;
};

/** One registry backed link. Active and parent markers are resolver output. */
export function NavLink({
  item,
  locale,
  className,
  activeClassName,
  parentClassName,
  showIcon = false,
  iconClassName,
  labelClassName,
  onNavigate,
}: NavLinkProps) {
  return (
    <Link
      href={withLocale(locale, item.href)}
      aria-current={item.active ? "page" : undefined}
      data-active-parent={item.parentActive ? "true" : undefined}
      onClick={onNavigate}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        item.active && activeClassName,
        item.parentActive && parentClassName,
        className,
      )}
    >
      {showIcon ? (
        <NavigationIcon name={item.icon} className={iconClassName ?? "size-4 shrink-0 text-muted-foreground"} />
      ) : null}
      <span className={cn("min-w-0 break-words", labelClassName)}>
        <NavLabel descriptor={item.labelDescriptor} fallbackKey={item.fallbackLabelKey} />
      </span>
    </Link>
  );
}
