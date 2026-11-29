"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LifeBuoyIcon, RefreshCwIcon } from "lucide-react";
import type { Locale } from "@/lib/i18n/routing";
import {
  resolveSupportContext,
  SUPPORT_CATEGORY_IDS,
  SUPPORT_PRIORITIES,
  type SupportCaseView,
  type SupportDraft,
  type SupportScenario,
} from "@/lib/mock/support";
import {
  createSupportFormSchema,
  type SupportFormOutput,
  type SupportFormValues,
} from "@/lib/store/support/schemas";
import {
  useSupportCustomerId,
  useSupportStore,
  useSupportStoreActions,
  useSupportStoreHydrated,
} from "@/lib/store/support/hooks";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  CardContent,
  CardHeader,
  CardShell,
  DetailShell,
  PageContainer,
  PageHeader,
} from "@/components/storefront/primitives";
import { EmptyState, ErrorState, FormField, LoadingState, SuccessState } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import { SupportStatePage } from "./SupportStatePage";

const EMPTY_VALUES: SupportFormValues = { category: "", priority: "", description: "" };

function contextDraftFields(context: ReturnType<typeof resolveSupportContext> | null) {
  if (!context?.ok || !context.data) return {};
  return {
    orderId: context.data.orderId,
    orderNumber: context.data.orderNumber,
    shipmentId: context.data.shipmentId,
    shopName: context.data.shopName,
  };
}

export function ContactView({
  locale,
  scenario,
  orderRef,
  shipmentId,
}: {
  locale: Locale;
  scenario: SupportScenario;
  orderRef?: string;
  shipmentId?: string;
}) {
  const t = useTranslations("Support");
  const tr = (key: string, values?: Record<string, string | number>) =>
    t(key as Parameters<typeof t>[0], values as Parameters<typeof t>[1]);
  const typeT = (key: string) => tr(key);

  const hydrated = useSupportStoreHydrated();
  const customerId = useSupportCustomerId();
  const draft = useSupportStore((state) => state.draft);
  const { saveDraft, clearDraft, submitCase } = useSupportStoreActions();

  const [retryCount, setRetryCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<SupportCaseView | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [contextDismissed, setContextDismissed] = useState(false);
  const [restoredDraftKey, setRestoredDraftKey] = useState<string | null>(null);

  const validationMessages = useMemo(
    () => ({
      categoryRequired: t("categoryRequired"),
      priorityRequired: t("priorityRequired"),
      descriptionRequired: t("descriptionRequired"),
      descriptionMin: t("descriptionMin"),
      descriptionMax: t("descriptionMax"),
    }),
    [t],
  );
  const schema = useMemo(() => createSupportFormSchema(validationMessages), [validationMessages]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    trigger,
    formState: { errors },
  } = useForm<SupportFormValues, unknown, SupportFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
    mode: "onBlur",
  });

  const contextResult = useMemo(() => {
    void retryCount;
    if (!hydrated || !customerId) return null;
    return resolveSupportContext(customerId, orderRef, shipmentId, scenario);
  }, [customerId, hydrated, orderRef, retryCount, scenario, shipmentId]);

  const context = contextResult?.ok && !contextDismissed ? contextResult.data : null;
  const attachedContext = useMemo(() => contextDraftFields(contextResult?.ok && !contextDismissed ? contextResult : null), [contextDismissed, contextResult]);

  const { category = "", priority = "", description = "" } = useWatch({
    control,
    defaultValue: EMPTY_VALUES,
  });
  const restoreKey = customerId ? `${customerId}:${orderRef ?? ""}:${shipmentId ?? ""}` : null;
  const draftRestored = Boolean(
    draft && draft.customerPersonaId === customerId && restoredDraftKey === restoreKey,
  );

  useEffect(() => {
    if (!hydrated || !customerId || !contextResult || !restoreKey || restoredDraftKey === restoreKey) return;

    if (scenario.id === "invalid_form") {
      reset({ category: "", priority: "", description: "Too short" });
      void trigger();
    } else if (draft && draft.customerPersonaId === customerId) {
      reset({ category: draft.category, priority: draft.priority, description: draft.description });
    }

    queueMicrotask(() => setRestoredDraftKey(restoreKey));
  }, [contextResult, customerId, draft, hydrated, orderRef, reset, restoreKey, restoredDraftKey, scenario.id, shipmentId, trigger]);

  useEffect(() => {
    if (!hydrated || !customerId || !contextResult?.ok || created || contextDismissed) return;
    const parsed = schema.safeParse({ category, priority, description });
    if (!parsed.success) return;
    const timer = window.setTimeout(() => {
      const result = saveDraft(customerId, {
        customerPersonaId: customerId,
        ...parsed.data,
        ...attachedContext,
        updatedAt: new Date().toISOString(),
      } as SupportDraft);
      if (result.ok) setDraftSaved(true);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [attachedContext, category, contextDismissed, contextResult, created, customerId, description, hydrated, priority, saveDraft, schema]);

  if (!hydrated || !customerId || scenario.intakeVariant === "loading") {
    return (
      <PageContainer className="py-8 sm:py-12">
        <PageHeader eyebrow={tr("contactEyebrow")} title={tr("contactFormTitle")} description={tr("contactFormDescription")} />
        <LoadingState title={tr("loadingTitle")} message={tr("loadingMessage")} rows={6} />
      </PageContainer>
    );
  }

  if (scenario.intakeVariant === "error" || (contextResult?.ok === false && contextResult.error.retryable)) {
    return (
      <PageContainer className="py-8 sm:py-12">
        <PageHeader eyebrow={tr("contactEyebrow")} title={tr("contactFormTitle")} description={tr("contactFormDescription")} />
        <ErrorState
          title={tr("errorTitle")}
          message={tr("storageErrorMessage")}
          retryLabel={tr("retry")}
          onRetry={() => setRetryCount((value) => value + 1)}
        />
      </PageContainer>
    );
  }

  if (contextResult && !contextResult.ok) {
    return (
      <SupportStatePage
        kind="not_found"
        eyebrow={tr("contactEyebrow")}
        title={tr("contextNotFoundTitle")}
        message={tr(contextResult.error.messageKey)}
        backLabel={tr("backToCases")}
        backHref={withLocale(locale, "/account/orders")}
      />
    );
  }

  const onSubmit = (values: SupportFormOutput) => {
    if (!customerId) return;
    setSubmitting(true);
    setFailure(null);
    const result = submitCase(
      customerId,
      {
        customerPersonaId: customerId,
        ...values,
        ...attachedContext,
        updatedAt: new Date().toISOString(),
      },
      scenario.intakeVariant,
    );
    setSubmitting(false);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setCreated(result.data);
    setDraftSaved(false);
    setRestoredDraftKey(null);
  };

  const failureMessage = failure ?? (scenario.id === "invalid_form" ? tr("invalidFormHint") : null);

  if (created) {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
        <PageHeader eyebrow={tr("contactEyebrow")} title={tr("successTitle")} description={tr("successMessage", { reference: created.reference })} />
        <SuccessState title={created.reference} message={tr("successMessage", { reference: created.reference })} />
        <div className="flex flex-wrap gap-2">
          <Link href={withLocale(locale, `/support/cases/${encodeURIComponent(created.caseId)}`)} className={buttonVariants()}>
            {tr("viewCase")}
          </Link>
          <Link href={withLocale(locale, "/support/cases")} className={buttonVariants({ variant: "outline" })}>
            {tr("backToCases")}
          </Link>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-6 py-8 sm:py-12">
      <PageHeader eyebrow={tr("contactEyebrow")} title={tr("contactFormTitle")} description={tr("contactFormDescription")} />

      <DetailShell>
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("contactFormTitle")}</h2>
          </CardHeader>
          <CardContent className="space-y-5">
            {draftRestored ? <p className="text-sm text-emerald-600 dark:text-emerald-400">{tr("draftRestored")}</p> : null}
            {draftSaved ? <p className="text-xs text-muted-foreground">{tr("draftSaved")}</p> : null}
            {failureMessage ? (
              <ErrorState
                title={tr("invalidFormHint")}
                message={failureMessage}
                retryLabel={tr("retry")}
                onRetry={() => void handleSubmit(onSubmit)()}
              />
            ) : null}

            <form
              className="space-y-5"
              onSubmit={(event) => {
                void handleSubmit(onSubmit, () => setFailure(tr("invalidFormHint")))(event);
              }}
              noValidate
            >
              <FormField label={tr("fieldCategory")} htmlFor="support-category" error={errors.category?.message}>
                <select
                  id="support-category"
                  {...register("category")}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? "support-category-error" : undefined}
                  className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">{tr("categoryRequired")}</option>
                  {SUPPORT_CATEGORY_IDS.map((id) => (
                    <option key={id} value={id}>
                      {typeT(`category_${id}`)}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={tr("fieldPriority")} htmlFor="support-priority" error={errors.priority?.message}>
                <select
                  id="support-priority"
                  {...register("priority")}
                  aria-invalid={Boolean(errors.priority)}
                  aria-describedby={errors.priority ? "support-priority-error" : undefined}
                  className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">{tr("priorityRequired")}</option>
                  {SUPPORT_PRIORITIES.map((id) => (
                    <option key={id} value={id}>
                      {typeT(`priority_${id}`)}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label={tr("fieldDescription")}
                htmlFor="support-description"
                help={tr("fieldDescriptionHint")}
                error={errors.description?.message}
              >
                <textarea
                  id="support-description"
                  rows={6}
                  {...register("description")}
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={`support-description-help${errors.description ? " support-description-error" : ""}`}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </FormField>

              <div className="flex flex-wrap gap-2">
                <button type="submit" className={buttonVariants()} disabled={submitting}>
                  {submitting ? tr("submitting") : tr("submit")}
                </button>
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline" })}
                  onClick={() => {
                    reset(EMPTY_VALUES);
                    clearDraft(customerId);
                    setFailure(null);
                    setDraftSaved(false);
                    setRestoredDraftKey(null);
                  }}
                >
                  {tr("clearForm")}
                </button>
              </div>
            </form>
          </CardContent>
        </CardShell>

        <div className="space-y-4">
          {context ? (
            <CardShell>
              <CardHeader className="space-y-1">
                <div className="flex items-center gap-2">
                  <LifeBuoyIcon className="size-4 text-primary" aria-hidden="true" />
                  <h2 className="text-base font-semibold">{tr("contextTitle")}</h2>
                </div>
                <Badge variant="secondary">{pickText(context.statusLabel, locale)}</Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{tr("orderNumberLabel")}</p>
                  <p className="font-mono font-medium">{context.orderNumber}</p>
                </div>
                {context.shipmentId ? (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">{tr("shipmentLabel")}</p>
                    <p className="font-mono font-medium">{context.shipmentId}</p>
                  </div>
                ) : null}
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">{tr("shopLabel")}</p>
                  <p className="font-medium">{pickText(context.shopName, locale)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setContextDismissed(true)}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  {tr("contextRemove")}
                </button>
              </CardContent>
            </CardShell>
          ) : (
            <EmptyState title={tr("contextTitle")} message={tr("contactFormDescription")} icon={<LifeBuoyIcon className="size-5" />} />
          )}

          <CardShell>
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">{tr("prototypeNote")}</p>
              <Link href={withLocale(locale, "/support/cases")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {tr("backToCases")}
              </Link>
            </CardContent>
          </CardShell>
        </div>
      </DetailShell>
    </PageContainer>
  );
}
