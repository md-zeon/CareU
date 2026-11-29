"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CardShell, CardContent, DetailShell, CardHeader } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getAreaDetail,
  type ReturnsSupportScenario,
  type SellerBalanceView,
} from "@/lib/mock/platform-admin/returns-support";
import { useReturnsSupportData } from "@/lib/store/admin/returns-support-hooks";
import {
  RsActivityList,
  RsAreaGate,
  RsDetailGrid,
  RsField,
  RsListState,
  RsMoney,
  RsNotFound,
  RsPolicyList,
  RsScenarioNotice,
  RsSectionHeader,
  RsStack,
  RsStatusChip,
  rsCountLabel,
  rsDetailHref,
  rsQueryHref,
  useRsT,
} from "./returns-support-ui";
import { rsText } from "./returns-support-i18n";

type Props = {
  locale: Locale;
  id: string;
  scenario: ReturnsSupportScenario;
  status: string;
  page: number;
};

const PATH = "/admin/returns-support/balances";

export function ReturnsSupportBalanceDetailView(props: Props) {
  return (
    <RsAreaGate locale={props.locale} area="balances" scenario={props.scenario}>
      <ReturnsSupportBalanceDetailContent {...props} />
    </RsAreaGate>
  );
}

function ReturnsSupportBalanceDetailContent({ locale, id, scenario, status, page }: Props) {
  const tr = useRsT();
  const router = useRouter();
  const data = useReturnsSupportData();

  const rawBalance = getAreaDetail("balances", id, data) as SellerBalanceView | null;
  const balance = rawBalance && !rawBalance.isFirstParty && rawBalance.shopId !== "shop-caru"
    ? rawBalance
    : null;
  const refreshHref = rsQueryHref(locale, PATH, { scenario: "default", status, page });
  const inlineScenario =
    scenario === "loading" || scenario === "error" || scenario === "empty" ? scenario : null;
  const notFound = scenario === "not_found" || !balance;
  const noticeScenario = notFound ? "default" : scenario;
  const activity = balance
    ? data.activity.filter(
        (event) =>
          event.entityId === balance.shopId ||
          balance.eligibilityEntries.some((entry) => entry.payoutItemId === event.entityId),
      )
    : [];

  if (notFound) {
    return (
      <RsStack>
        <RsScenarioNotice locale={locale} scenario={noticeScenario} refreshHref={refreshHref} />
        {scenario === "not_found" ? null : (
          <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
        )}
        <RsNotFound locale={locale} />
      </RsStack>
    );
  }

  if (!balance) return null;

  return (
    <RsStack>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={rsQueryHref(locale, PATH, { status, page })}
            className="text-sm font-medium underline underline-offset-4"
          >
            {tr("returnsSupport.common.backToHub")}
          </Link>
          <Badge variant="secondary">{tr("returnsSupport.prototypeBadge")}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {rsText(balance.shopLabel, locale)}
        </h1>
        <p className="text-sm text-muted-foreground">
          {tr("returnsSupport.fields.shopId")}: {balance.shopId}
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {tr("returnsSupport.common.firstPartyNotice")}
        </p>
        <RsPolicyList
          kinds={["firstPartyExcluded", "payoutCadence", "payoutMinimum", "commissionRates", "noRealMoney"]}
        />
      </header>

      <RsScenarioNotice locale={locale} scenario={noticeScenario} refreshHref={refreshHref} />
      {inlineScenario ? (
        <RsListState locale={locale} scenario={inlineScenario} onRetry={() => router.refresh()} />
      ) : null}

      {inlineScenario === null ? (
        <>
          <section className="space-y-3" aria-label={tr("returnsSupport.areas.balances.title")}>
            <RsSectionHeader
              title={tr("returnsSupport.areas.balances.title")}
              description={tr("returnsSupport.areas.balances.intro")}
            />
            <CardShell>
              <CardContent className="space-y-4">
                <RsDetailGrid>
                  <RsField labelKey="returnsSupport.common.available">
                    <div className="space-y-1">
                      <RsMoney amountPoisha={balance.availablePoisha} locale={locale} />
                      <p className="text-xs text-muted-foreground">{balance.availablePoisha}</p>
                    </div>
                  </RsField>
                  <RsField labelKey="returnsSupport.common.pendingAmount">
                    <div className="space-y-1">
                      <RsMoney amountPoisha={balance.pendingPoisha} locale={locale} />
                      <p className="text-xs text-muted-foreground">{balance.pendingPoisha}</p>
                    </div>
                  </RsField>
                  <RsField labelKey="returnsSupport.common.blockedAmount">
                    <div className="space-y-1">
                      <RsMoney amountPoisha={balance.blockedPoisha} locale={locale} />
                      <p className="text-xs text-muted-foreground">{balance.blockedPoisha}</p>
                    </div>
                  </RsField>
                </RsDetailGrid>
              </CardContent>
            </CardShell>
          </section>

          <section className="space-y-3" aria-labelledby="rs-balance-eligibility">
            <h2 id="rs-balance-eligibility" className="text-base font-semibold">
              {tr("returnsSupport.common.eligibilityImpact")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {rsCountLabel(tr, balance.eligibilityEntries.length)}
            </p>
            {balance.eligibilityEntries.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tr("returnsSupport.form.noItems")}</p>
            ) : (
              <div className="space-y-4">
                {balance.eligibilityEntries.map((entry) => {
                  const deliveryChipStatus = entry.deliveryStatus.toUpperCase();
                  return (
                    <DetailShell key={entry.id}>
                      <CardHeader className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold">{rsText(entry.itemLabel, locale)}</h3>
                          <RsStatusChip status={entry.status} />
                          <RsStatusChip status={deliveryChipStatus} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {entry.id} · {tr("returnsSupport.fields.orderNumber")}: {entry.orderNumber} · {" "}
                          {tr("returnsSupport.fields.itemId")}: {entry.itemId}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <RsDetailGrid>
                          <RsField labelKey="returnsSupport.common.delivery">
                            <RsStatusChip status={deliveryChipStatus} />
                          </RsField>
                          <RsField labelKey="returnsSupport.common.reason">
                            {rsText(entry.reasonLabel, locale)}
                          </RsField>
                        </RsDetailGrid>
                        <div className="flex flex-wrap gap-2">
                          {entry.disputeId ? (
                            <Link
                              href={rsDetailHref(locale, "disputes", entry.disputeId)}
                              className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                            >
                              {tr("returnsSupport.common.linkedDispute")}
                            </Link>
                          ) : null}
                          {entry.refundId ? (
                            <Link
                              href={rsDetailHref(locale, "refunds", entry.refundId)}
                              className="inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted"
                            >
                              {tr("returnsSupport.common.linkedRefund")}
                            </Link>
                          ) : null}
                        </div>
                      </CardContent>
                    </DetailShell>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="rs-balance-activity">
            <h2 id="rs-balance-activity" className="text-base font-semibold">
              {tr("returnsSupport.hub.activityTitle")}
            </h2>
            <RsActivityList events={activity} locale={locale} />
          </section>
        </>
      ) : null}
    </RsStack>
  );
}
