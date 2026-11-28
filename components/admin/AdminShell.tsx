"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Bell,
  Check,
  CircleHelp,
  Globe,
  LayoutDashboard,
  LockKeyhole,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings2,
  ShieldCheck,
  Store,
  Truck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type { MockScenario } from "@/lib/mock/types";
import { getAdminAlertCount, getAdminAlerts, getAdminAreasForRole, getAdminRoleLabel } from "@/lib/mock/platform-admin";
import type { AdminArea, AdminTone, AdminAlertSeverity } from "@/lib/mock/platform-admin";
import { usePrototypeSession } from "@/lib/prototype/session";
import { cn } from "@/lib/utils";

const areaIcons: Record<string, typeof LayoutDashboard> = {
  layout: LayoutDashboard,
  store: Store,
  package: Package,
  truck: Truck,
  shield: ShieldCheck,
  settings: Settings2,
};

const toneClasses: Record<AdminTone, string> = {
  default: "bg-muted text-foreground",
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  danger: "bg-destructive/10 text-destructive",
};

const severityClasses: Record<AdminAlertSeverity, string> = {
  info: "bg-sky-500",
  warning: "bg-amber-500",
  critical: "bg-destructive",
};

export function AdminToneBadge({ tone, children }: { tone?: AdminTone; children: ReactNode }) {
  return <Badge variant="secondary" className={cn("gap-1", tone ? toneClasses[tone] : undefined)}>{children}</Badge>;
}

export function AdminShell({
  locale,
  alertScenario = "default",
  children,
}: {
  locale: Locale;
  alertScenario?: MockScenario;
  children: ReactNode;
}) {
  const t = useTranslations("Admin");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const pathname = usePathname();
  const { activePersona, openPanel } = usePrototypeSession();
  const roleKey = activePersona.kind === "platform" ? activePersona.platformRole : undefined;
  const areas = getAdminAreasForRole(roleKey).filter((area) => area.visible);
  const roleLabel = getAdminRoleLabel(roleKey);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [justMarked, setJustMarked] = useState(false);

  const alertsResult = getAdminAlerts(roleKey, { scenario: alertScenario });
  const alerts = alertsResult.scenario === "default" || alertsResult.scenario === "success" || alertsResult.scenario === "empty"
    ? alertsResult.data
    : [];
  const displayedCount = alertScenario === "loading" || alertScenario === "error" ? getAdminAlertCount(roleKey) : alerts.length;

  const otherLocale: Locale = locale === "en" ? "bn" : "en";
  const alternatePath = pathname.replace(/^\/(en|bn)(?=\/|$)/, `/${otherLocale}`);

  function navItem(area: AdminArea) {
    const Icon = areaIcons[area.iconKey] ?? LayoutDashboard;
    const href = withLocale(locale, area.href);
    const active = area.href === "/admin" ? pathname === href : pathname.startsWith(href);
    return (
      <Link
        key={area.id}
        href={href}
        aria-current={active ? "page" : undefined}
        title={collapsed ? pickText(area.label, locale) : undefined}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          collapsed ? "justify-center px-2" : "justify-start",
        )}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {collapsed ? <span className="sr-only">{pickText(area.label, locale)}</span> : <span className="truncate">{pickText(area.label, locale)}</span>}
      </Link>
    );
  }

  const groupedAreas = [
    { key: "nav.overviewGroup", areas: areas.filter((area) => area.group === "overview") },
    { key: "nav.operationsGroup", areas: areas.filter((area) => area.group === "operations") },
    { key: "nav.governanceGroup", areas: areas.filter((area) => area.group === "governance") },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? tr("shell.closePanel") : tr("shell.sidebarLabel")}
            aria-expanded={mobileOpen}
            className="inline-flex size-9 items-center justify-center rounded-md border bg-background hover:bg-muted md:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <PanelLeftOpen className="size-4" />}
          </button>
          <Link href={withLocale(locale, "/admin")} className="flex items-center gap-2 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <span className="hidden sm:inline">{tr("workspaceTitle")}</span>
          </Link>
          <Badge variant="secondary" className="hidden gap-1 lg:inline-flex">
            <LockKeyhole className="size-3" aria-hidden="true" />
            {tr("prototypeBadge")}
          </Badge>

          <div className="relative hidden flex-1 px-4 md:block">
            <Search className="pointer-events-none absolute left-6 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              aria-label={tr("shell.globalSearchLabel")}
              placeholder={tr("shell.globalSearchPlaceholder")}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="h-9 w-full max-w-md rounded-md border bg-muted/40 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/40"
            />
            {searchFocused ? (
              <p role="note" className="absolute left-6 top-full z-20 mt-1 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground shadow-sm">
                {tr("shell.searchNotice")}
              </p>
            ) : null}
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              href={alternatePath}
              aria-label={tr("shell.languageLabel")}
              className="inline-flex h-9 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium hover:bg-muted"
            >
              <Globe className="size-4" aria-hidden="true" />
              <span>{otherLocale === "bn" ? "বাং" : "EN"}</span>
            </Link>
            <div className="relative">
              <button
                type="button"
                aria-label={tr("shell.helpLabel")}
                aria-expanded={helpOpen}
                onClick={() => { setHelpOpen((open) => !open); setNotificationsOpen(false); }}
                className="inline-flex size-9 items-center justify-center rounded-md border bg-background hover:bg-muted"
              >
                <CircleHelp className="size-4" />
              </button>
              {helpOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border bg-card p-4 text-sm shadow-lg">
                  <p className="font-semibold">{tr("shell.helpTitle")}</p>
                  <p className="mt-1 text-muted-foreground">{tr("shell.helpMessage")}</p>
                </div>
              ) : null}
            </div>
            <div className="relative">
              <button
                type="button"
                aria-label={tr("shell.notificationsLabel")}
                aria-expanded={notificationsOpen}
                onClick={() => { setNotificationsOpen((open) => !open); setHelpOpen(false); }}
                className="relative inline-flex size-9 items-center justify-center rounded-md border bg-background hover:bg-muted"
              >
                <Bell className="size-4" />
                <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground" aria-label={t("shell.alertsBadge", { count: displayedCount })}>
                  {displayedCount}
                </span>
              </button>
              {notificationsOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-card shadow-lg">
                  <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                    <p className="text-sm font-semibold">{tr("shell.notificationsPanelTitle")}</p>
                    <button
                      type="button"
                      onClick={() => { setSeenIds(alerts.map((alert) => alert.id)); setJustMarked(true); }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      {tr("shell.markAllSeen")}
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {alerts.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-muted-foreground">{tr("shell.notificationsPanelEmpty")}</p>
                    ) : (
                      alerts.map((alert) => {
                        const seen = alert.reviewState === "seen" || seenIds.includes(alert.id);
                        return (
                          <Link
                            key={alert.id}
                            href={withLocale(locale, alert.href)}
                            onClick={() => setNotificationsOpen(false)}
                            className="flex gap-3 border-b px-4 py-3 last:border-0 hover:bg-muted/50"
                          >
                            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", severityClasses[alert.severity])} aria-hidden="true" />
                            <span className="min-w-0 flex-1 space-y-1">
                              <span className={cn("block text-sm", seen ? "text-muted-foreground" : "font-medium")}>{pickText(alert.title, locale)}</span>
                              <span className="block text-xs text-muted-foreground">{pickText(alert.createdAtLabel, locale)}</span>
                              {alert.relatedEntityLabel ? (
                                <span className="block truncate text-xs text-muted-foreground">{pickText(alert.relatedEntityLabel, locale)}</span>
                              ) : null}
                            </span>
                            <span className="sr-only">{tr("shell.openAlert")}</span>
                          </Link>
                        );
                      })
                    )}
                  </div>
                  {justMarked ? <p role="status" className="border-t px-4 py-2 text-xs text-muted-foreground">{tr("shell.markedSeen")}</p> : null}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={openPanel}
              aria-label={tr("shell.personaLabel")}
              className="flex h-9 items-center gap-2 rounded-md border bg-background px-2 text-left hover:bg-muted"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {pickText(activePersona.label, locale).slice(0, 1)}
              </span>
              <span className="hidden max-w-36 truncate text-xs font-medium sm:block">{pickText(activePersona.label, locale)}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex items-start">
        {mobileOpen ? (
          <button
            type="button"
            aria-label={tr("shell.closePanel")}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
          />
        ) : null}
        <aside
          aria-label={tr("shell.sidebarLabel")}
          className={cn(
            "z-40 shrink-0 border-r bg-background transition-[width] duration-200",
            collapsed ? "w-16" : "w-60",
            mobileOpen ? "fixed inset-y-14 left-0 block w-60" : "hidden md:block md:sticky md:top-14 md:h-[calc(100vh-3.5rem)]",
          )}
        >
          <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? tr("shell.expandSidebar") : tr("shell.collapseSidebar")}
              className={cn(
                "hidden items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted md:inline-flex",
                collapsed ? "justify-center" : "justify-end",
              )}
            >
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              {collapsed ? null : tr("shell.collapseSidebar")}
            </button>
            <nav className="flex flex-col gap-4" aria-label={tr("shell.sidebarLabel")}>
              {groupedAreas.map((group) => (
                <div key={group.key} className="space-y-1">
                  {!collapsed ? (
                    <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{tr(group.key as Parameters<typeof tr>[0])}</p>
                  ) : (
                    <div className="mx-2 border-t" />
                  )}
                  {group.areas.map(navItem)}
                </div>
              ))}
            </nav>
            {roleLabel ? (
              <div className={cn("mt-auto rounded-lg bg-muted/60 p-3", collapsed && "px-2")}>
                {collapsed ? null : (
                  <>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{tr("roleLabel")}</p>
                    <p className="mt-1 text-xs font-medium">{pickText(roleLabel, locale)}</p>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-7xl space-y-6 px-3 py-6 sm:px-6 sm:py-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1 md:hidden">
                <LockKeyhole className="size-3" aria-hidden="true" />
                {tr("prototypeBadge")}
              </Badge>
              <p className="text-xs text-muted-foreground">{tr("prototypeNote")}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
