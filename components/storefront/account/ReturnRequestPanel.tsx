"use client";

/** Browser-only return request form for a signed in customer's own order item. */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { AlertTriangleIcon, PackageIcon } from "lucide-react";
import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import {
  CUSTOMER_RETURN_REASONS,
  getCustomerOwnedItems,
  sharedReturnsStore,
  type CustomerReturnReason,
  type ReturnsSupportScenario,
} from "@/lib/mock/platform-admin/returns-support";
import { usePrototypeSession } from "@/lib/prototype/session";
import { useAccountCustomerId } from "@/lib/store/account/hooks";
import {
  useCustomerReturnActions,
  useCustomerReturnReady,
  useCustomerReturnStoreShallow,
} from "@/lib/store/account/return-requests-hooks";
import type {
  CustomerReturnError,
  CustomerReturnSuccessData,
} from "@/lib/store/account/return-requests";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { EmptyState, ErrorState, LoadingState, SuccessState } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";

function snapshotMoney(value: string, locale: Locale): string {
  try {
    return formatPrice(BigInt(value), locale);
  } catch {
    return value;
  }
}

export function ReturnRequestPanel({
  locale,
  orderNumber,
  itemId,
  scenario,
}: {
  locale: Locale;
  orderNumber: string;
  itemId?: string;
  scenario: ReturnsSupportScenario;
}) {
  const t = useTranslations("Account.returnRequests");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const router = useRouter();
  const { setActivePersona } = usePrototypeSession();
  const customerId = useAccountCustomerId();
  const ready = useCustomerReturnReady();
  const { submitCustomerReturn } = useCustomerReturnActions();
  const drafts = useCustomerReturnStoreShallow((state) => state.drafts);
  const sharedReturns = useStore(sharedReturnsStore, useShallow((state) => state.returns));

  const ownedItems = useMemo(
    () => (customerId ? getCustomerOwnedItems(customerId, orderNumber) : []),
    [customerId, orderNumber],
  );
  const [selectedItemId, setSelectedItemId] = useState(itemId ?? ownedItems[0]?.itemId ?? "");
  const [reason, setReason] = useState<CustomerReturnReason | "">("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<CustomerReturnError | null>(null);
  const [submitted, setSubmitted] = useState<CustomerReturnSuccessData | null>(null);

  const selectedItem = ownedItems.find((item) => item.itemId === selectedItemId) ?? null;
  const missingItem = Boolean(itemId) && !selectedItem;
  const existingReturns = sharedReturns.filter(
    (item) => item.customerPersonaId === customerId && item.orderNumber === orderNumber,
  );
  const existingDrafts = drafts.filter(
    (item) => item.personaId === customerId && item.orderNumber === orderNumber,
  );

  function messageFor(key: string): string {
    const prefix = "Account.returnRequests.errors.";
    return key.startsWith(prefix) ? tr(`errors.${key.slice(prefix.length)}`) : tr("errors.invalid");
  }

  function openAdminReturn(returnId: string) {
    setActivePersona("platform-admin");
    router.push(withLocale(locale, `/admin/returns-support/returns/${encodeURIComponent(returnId)}`));
  }

  if (scenario === "loading" || !ready) {
    return <LoadingState title={tr("loadingTitle")} message={tr("loadingMessage")} rows={4} />;
  }

  if (scenario === "no_access" || !customerId) {
    return (
      <EmptyState
        title={tr("noAccessTitle")}
        message={tr("noAccessMessage")}
        icon={<PackageIcon className="size-5" />}
      />
    );
  }

  if (scenario === "error") {
    return <ErrorState title={tr("errorTitle")} message={tr("errorMessage")} />;
  }

  if (scenario === "empty") {
    return (
      <EmptyState
        title={tr("emptyTitle")}
        message={tr("emptyMessage")}
        icon={<PackageIcon className="size-5" />}
      />
    );
  }

  if (scenario === "not_found" || missingItem || !selectedItem) {
    return (
      <EmptyState
        title={tr("notFoundTitle")}
        message={tr("notFoundMessage")}
        icon={<PackageIcon className="size-5" />}
      />
    );
  }

  const showSuccess = submitted || scenario === "success";
  const successReturnId = submitted?.returnId ?? existingReturns[0]?.id;

  return (
    <CardShell>
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{tr("eyebrow")}</Badge>
        </div>
        <h3 className="text-base font-semibold">{tr("title")}</h3>
        <p className="text-sm text-muted-foreground">{tr("description")}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {scenario === "validation" ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {tr("validationMessage")}
          </p>
        ) : null}
        {scenario === "stale" ? (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{tr("staleMessage")}</span>
          </p>
        ) : null}

        {showSuccess ? (
          <div className="space-y-3">
            <SuccessState title={tr("successTitle")} message={tr("successMessage")} />
            {successReturnId ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3">
                <div className="space-y-1 text-sm">
                  <p className="text-xs text-muted-foreground">{tr("returnIdLabel")}</p>
                  <p className="font-mono font-medium">{successReturnId}</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => openAdminReturn(successReturnId)}>
                  {tr("openAdminReview")}
                </Button>
                <p className="w-full text-xs text-muted-foreground">{tr("adminPersonaHint")}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const result = submitCustomerReturn(
              {
                locale,
                stale: scenario === "stale",
                orderNumber,
                itemId: selectedItem.itemId,
                reason: reason as CustomerReturnReason,
                description,
              },
              customerId,
            );
            if (result.ok) {
              setSubmitted(result.data);
              setError(null);
              setDescription("");
              setReason("");
              return;
            }
            setError(result.error);
            setSubmitted(null);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="return-item" className="block text-xs font-medium text-muted-foreground">
                {tr("itemLabel")}
              </label>
              <select
                id="return-item"
                value={selectedItem.itemId}
                onChange={(event) => {
                  setSelectedItemId(event.target.value);
                  setError(null);
                }}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                {ownedItems.map((item) => (
                  <option key={item.itemId} value={item.itemId}>
                    {pickText(item.itemTitle, locale)} · {item.itemId}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 rounded-lg border bg-muted/20 p-3 text-sm">
              <p className="text-xs text-muted-foreground">{tr("snapshotAmountLabel")}</p>
              <p className="font-semibold tabular-nums">{snapshotMoney(selectedItem.snapshotAmountPoisha, locale)}</p>
              <p className="text-xs text-muted-foreground">{selectedItem.shopId}</p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="return-reason" className="block text-xs font-medium text-muted-foreground">
              {tr("reasonLabel")}
            </label>
            <select
              id="return-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value as CustomerReturnReason | "");
                setError(null);
              }}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">{tr("reasonPlaceholder")}</option>
              {CUSTOMER_RETURN_REASONS.map((value) => (
                <option key={value} value={value}>{tr(`reason.${value}`)}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="return-description" className="block text-xs font-medium text-muted-foreground">
              {tr("descriptionLabel")}
            </label>
            <textarea
              id="return-description"
              rows={3}
              value={description}
              placeholder={tr("descriptionPlaceholder")}
              onChange={(event) => {
                setDescription(event.target.value);
                setError(null);
              }}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>

          {error ? (
            <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              <p className="font-medium">{messageFor(error.messageKey)}</p>
              {Object.entries(error.fieldErrors ?? {}).flatMap(([field, messages]) =>
                (messages ?? []).map((message) => (
                  <p key={`${field}-${message}`}>
                    {field === "description" ? tr("descriptionLabel") : tr("reasonLabel")}: {messageFor(message)}
                  </p>
                )),
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit">{tr("submit")}</Button>
            <Link
              href={withLocale(locale, `/account/orders/${encodeURIComponent(orderNumber)}`)}
              className={buttonVariants({ variant: "ghost" })}
            >
              {tr("backToOrder")}
            </Link>
          </div>
        </form>

        <div className="space-y-3 border-t pt-4">
          <h4 className="text-sm font-semibold">{tr("existingTitle")}</h4>
          {existingReturns.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr("existingEmpty")}</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {existingReturns.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <div className="space-y-1">
                    <p className="font-mono text-xs">{item.id}</p>
                    <p className="text-xs text-muted-foreground">
                      {tr("existingReason")}: {pickText(item.reason, locale)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{tr(`status.${item.status}`)}</Badge>
                    <Button type="button" size="sm" variant="outline" onClick={() => openAdminReturn(item.id)}>
                      {tr("openAdminReview")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {existingDrafts.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              {tr("savedAtLabel")}: {pickText(existingDrafts[existingDrafts.length - 1]?.savedAtLabel, locale)}
            </p>
          ) : null}
        </div>

        <p className="text-xs leading-5 text-muted-foreground">{tr("windowNote")}</p>
        <p className="text-xs leading-5 text-muted-foreground">{tr("prototypeNote")}</p>
      </CardContent>
    </CardShell>
  );
}
