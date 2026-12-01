"use client";

import { useId } from "react";

import { NavLabel } from "./NavLabel";
import { NavLink } from "./NavLink";
import type { Locale } from "@/lib/i18n/routing";
import type {
  NavigationGroupId,
  ResolvedNavGroup,
  ResolvedNavItem,
} from "@/lib/navigation/types";
import { cn } from "@/lib/utils";

export type NavLinkListProps = {
  items: readonly ResolvedNavItem[];
  groups?: readonly ResolvedNavGroup[];
  grouped?: boolean;
  onlyGroups?: readonly NavigationGroupId[];
  locale: Locale;
  containerClassName?: string;
  listClassName?: string;
  itemClassName?: string;
  activeClassName?: string;
  parentClassName?: string;
  groupHeadingClassName?: string;
  labelClassName?: string;
  showIcons?: boolean;
  onNavigate?: () => void;
};

/** Presentational link list shared by registry fallbacks and hydrated shells. */
export function NavLinkList({
  items,
  groups,
  grouped = false,
  onlyGroups,
  locale,
  containerClassName,
  listClassName,
  itemClassName,
  activeClassName,
  parentClassName,
  groupHeadingClassName,
  labelClassName,
  showIcons = false,
  onNavigate,
}: NavLinkListProps) {
  const headingId = useId();
  const linkProps = {
    locale,
    className: itemClassName,
    activeClassName,
    parentClassName,
    showIcon: showIcons,
    labelClassName,
    onNavigate,
  };

  const visibleGroups = (groups ?? []).filter(
    (group) => !onlyGroups || onlyGroups.includes(group.id),
  );
  const visibleItems = onlyGroups
    ? items.filter((item) => onlyGroups.includes(item.group))
    : items;

  if (grouped) {
    return (
      <div className={cn("space-y-6", containerClassName)}>
        {visibleGroups.map((group) => (
          <nav
            key={group.id}
            aria-labelledby={`${headingId}-${group.id}`}
            className="space-y-3"
          >
            <h2
              id={`${headingId}-${group.id}`}
              className={cn("text-sm font-semibold", groupHeadingClassName)}
            >
              <NavLabel descriptor={group.labelDescriptor} />
            </h2>
            <ul className={cn("space-y-2", listClassName)}>
              {group.items.map((item) => (
                <li key={item.routeId}>
                  <NavLink {...linkProps} item={item} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    );
  }

  return (
    <ul className={cn("flex flex-wrap items-center", listClassName)}>
      {visibleItems.map((item) => (
        <li key={item.routeId} className="min-w-0">
          <NavLink {...linkProps} item={item} />
        </li>
      ))}
    </ul>
  );
}
