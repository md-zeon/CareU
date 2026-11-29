"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, DetailShell, ListShell, ListItem, Stack } from "@/components/storefront/primitives";
import { InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { getSellerScenario, getSellerShopStatus, type SellerShopStatusView } from "@/lib/mock/seller";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import {
  useSellerShopAccess,
  useSellerShopActions,
  useSellerShopDisplayStatus,
  useSellerShopId,
  useSellerShopReady,
  useSellerShopStore,
} from "@/lib/store/seller/shop-hooks";
import type { SellerShopStatus } from "@/lib/store/seller/shop-types";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const STATUS_COPY: Record<SellerShopStatus, { title: string; message: string }> = {
  active: { title: "shopStatus.activeTitle", message: "shopStatus.activeMessage" },
  paused: { title: "shopStatus.pauseTitle", message: "shopStatus.pauseMessage" },
  suspended: { title: "shopStatus.suspendedTitle", message: "shopStatus.suspendedMessage" },
};

export function SellerShopStatusView({
  locale,
  scenario,
  status,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
  status?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const ready = useSellerShopReady();
  const personaId = useSellerPersonaId();
  const access = useSellerShopAccess();
  const shopId = useSellerShopId();
  const previewStatus = useSellerShopStore((state) => state.previewStatus);
  const displayStatus = useSellerShopDisplayStatus();
  const { setStatus, setPreviewStatus } = useSellerShopActions();
  const [failure, setFailure] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;
  const hasStatus = Array.isArray(status) ? status.length > 0 : Boolean(status);
  const requestedStatus: SellerShopStatusView | null = hasStatus ? getSellerShopStatus(status) : null;

  useEffect(() => {
    if (!ready || !personaId) return;
    setPreviewStatus(personaId, requestedStatus);
  }, [personaId, ready, requestedStatus, setPreviewStatus]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("shopStatus.eyebrow")}
      title={tr("shopStatus.title")}
      description={tr("shopStatus.intro")}
    />
  );

  if (!ready || !personaId || !shopId || !access || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={5} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={5} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={4} />
      </div>
    );
  }

  const canChange = access === "owner" && previewStatus === null;

  const updateStatus = (next: "active" | "paused") => {
    setFailure(null);
    setUpdated(false);
    const result = setStatus(personaId, next);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setUpdated(true);
  };

  const copy = STATUS_COPY[displayStatus];
  const roleNoteKey = access === "first_party" ? "shopStatus.firstPartyNote" : "shopStatus.readOnlyNote";

  return (
    <div className="space-y-6">
      {header}

      {access === "first_party" ? (
        <SellerFirstPartyNotice locale={locale} body={tr(roleNoteKey)} />
      ) : !canChange ? (
        <p className="rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground" role="note">
          {previewStatus ? tr("shopStatus.previewNote") : tr(roleNoteKey)}
        </p>
      ) : null}

      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}
      {updated ? <SuccessState title={tr("shopStatus.updatedTitle")} message={tr("shopStatus.updatedMessage")} /> : null}

      <DetailShell>
        <Stack>
          <CardShell>
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{tr("shopStatus.currentTitle")}</h2>
              <Badge variant={displayStatus === "active" ? "default" : "secondary"}>
                {tr(`shopStatus.statusLabels.${displayStatus}`)}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
              <div className="space-y-1">
                <p className="text-base font-semibold">{tr(copy.title)}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{tr(copy.message)}</p>
              </div>
              {displayStatus === "suspended" ? (
                <p className="rounded-xl bg-muted/40 px-3 py-2 text-sm text-muted-foreground" role="note">
                  {tr("shopStatus.platformSetNote")}
                </p>
              ) : null}
              <p className="text-sm leading-relaxed text-muted-foreground">{tr("shopStatus.existingOrdersNote")}</p>
              {previewStatus ? (
                <p className="text-sm text-muted-foreground">{tr("shopStatus.previewNote")}</p>
              ) : null}
            </CardContent>
          </CardShell>
        </Stack>

        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("shopStatus.currentLabel")}</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {canChange ? (
                <>
                  {displayStatus === "paused" ? (
                    <button type="button" className={buttonVariants()} onClick={() => updateStatus("active")}>
                      {tr("shopStatus.reactivate")}
                    </button>
                  ) : (
                    <button type="button" className={buttonVariants()} onClick={() => updateStatus("paused")}>
                      {tr("shopStatus.pause")}
                    </button>
                  )}
                  <button
                    type="button"
                    className={buttonVariants({ variant: "outline" })}
                    onClick={() => setPreviewStatus(personaId, "suspended")}
                  >
                    {tr("shopStatus.previewSuspended")}
                  </button>
                </>
              ) : previewStatus ? (
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline" })}
                  onClick={() => setPreviewStatus(personaId, null)}
                >
                  {tr("shopStatus.clearPreview")}
                </button>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">{tr(roleNoteKey)}</p>
              )}
            </CardContent>
          </CardShell>

          <CardShell>
            <CardContent>
              <ListShell>
                <ListItem>
                  <p className="text-sm leading-relaxed text-muted-foreground">{tr("shopStatus.platformSetNote")}</p>
                </ListItem>
              </ListShell>
            </CardContent>
          </CardShell>

          <CardShell>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">{tr("prototypeNote")}</p>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}
