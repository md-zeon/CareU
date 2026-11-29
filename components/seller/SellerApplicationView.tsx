"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell, DetailShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockSellerApplicationById } from "@/lib/mock/shops";
import { getSellerScenario, type SellerApplicationScenario } from "@/lib/mock/seller";
import type { MockSellerApplication } from "@/lib/mock/shops/types";
import { SELLER_APPLICATION_MESSAGE_KEYS } from "@/lib/store/seller/message-keys";
import { createSellerApplicationSchema, type SellerApplicationFormOutput, type SellerApplicationFormValues } from "@/lib/store/seller/schemas";
import { EMPTY_SELLER_APPLICATION, type SellerApplicationDraft } from "@/lib/store/seller/types";
import { useSellerPersonaId, useSellerStore, useSellerStoreActions, useSellerStoreHydrated } from "@/lib/store/seller/hooks";
import { SellerDocumentChecklist } from "./SellerDocumentChecklist";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function draftToValues(draft: SellerApplicationDraft): SellerApplicationFormValues {
  return {
    type: draft.type,
    fullName: draft.fullName,
    phone: draft.phone,
    email: draft.email,
    businessName: draft.businessName,
    tradeLicense: draft.tradeLicense,
    address: draft.address,
    taxId: draft.taxId,
  };
}

function valuesFromFixture(fixture: MockSellerApplication): SellerApplicationFormValues {
  return {
    type: fixture.type,
    fullName: fixture.profileFields.fullName ?? "",
    phone: fixture.profileFields.phone ?? "",
    email: fixture.profileFields.email ?? "",
    businessName: fixture.profileFields.businessName ?? "",
    tradeLicense: fixture.profileFields.tradeLicense ?? "",
    address: fixture.profileFields.address ?? "",
    taxId: fixture.profileFields.taxId ?? "",
  };
}

function applicantTypeFrom(value: string | undefined): "individual" | "business" {
  return value === "business" ? "business" : "individual";
}

export function SellerApplicationView({
  locale,
  scenario,
  applicantType,
  correction,
}: {
  locale: Locale;
  scenario: SellerApplicationScenario;
  applicantType?: string;
  correction?: string;
}) {
  const t = useTranslations("Seller");
  const tr = useCallback(
    (key: string, values?: Record<string, string | number>) =>
      t(key as Parameters<typeof t>[0], values as Parameters<typeof t>[1]),
    [t],
  );
  const hydrated = useSellerStoreHydrated();
  const personaId = useSellerPersonaId();
  const draft = useSellerStore((state) => state.draft);
  const { saveDraft, submitApplication } = useSellerStoreActions();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [submittedDraft, setSubmittedDraft] = useState<SellerApplicationDraft | null>(null);
  const [restoredKey, setRestoredKey] = useState<string | null>(null);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [successPrepared, setSuccessPrepared] = useState(false);

  const validationMessages = useMemo(
    () => ({
      typeRequired: tr("validation.typeRequired"),
      fullNameRequired: tr("validation.fullNameRequired"),
      phoneRequired: tr("validation.phoneRequired"),
      phonePattern: tr("validation.phonePattern"),
      emailRequired: tr("validation.emailRequired"),
      emailPattern: tr("validation.emailPattern"),
      businessNameRequired: tr("validation.businessNameRequired"),
      tradeLicenseRequired: tr("validation.tradeLicenseRequired"),
      addressRequired: tr("validation.addressRequired"),
      shopNameRequired: tr("validation.shopNameRequired"),
      shopNameMax: tr("validation.shopNameMax"),
      slugRequired: tr("validation.slugRequired"),
      slugPattern: tr("validation.slugPattern"),
      shopTypeInvalid: tr("validation.shopTypeInvalid"),
    }),
    [tr],
  );
  const schema = useMemo(() => createSellerApplicationSchema(validationMessages), [validationMessages]);

  const initialValues = useMemo<SellerApplicationFormValues>(
    () => ({ ...EMPTY_SELLER_APPLICATION, type: applicantTypeFrom(applicantType) }),
    [applicantType],
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    trigger,
    formState: { errors },
  } = useForm<SellerApplicationFormValues, unknown, SellerApplicationFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
    mode: "onBlur",
  });

  const formValues = useWatch({ control, defaultValue: initialValues });
  const activeType = formValues.type ?? "individual";
  const checklistScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && scenario === "error" ? "default" : scenario;

  const correctionFixture = useMemo(() => {
    if (!correction) return null;
    const id = correction === "needs_changes" ? "app-4" : "app-3";
    const result = getMockSellerApplicationById(id);
    return result.scenario === "loading" || result.scenario === "error" || result.scenario === "empty"
      ? null
      : result.data;
  }, [correction]);

  useEffect(() => {
    if (!hydrated || !personaId || personaId === CAREU_PERSONA_ID) return;
    const key = `${personaId}:${applicantType ?? ""}:${correction ?? ""}:${scenario}`;
    if (restoredKey === key) return;

    if (scenario === "invalid_form") {
      reset({ ...EMPTY_SELLER_APPLICATION, type: applicantTypeFrom(applicantType) });
      void trigger();
      queueMicrotask(() => {
        setFailure(tr(SELLER_APPLICATION_MESSAGE_KEYS.invalidFormHint));
        setRestoredKey(key);
      });
      return;
    }

    if (correctionFixture) {
      reset(valuesFromFixture(correctionFixture));
    } else if (draft) {
      reset(draftToValues(draft));
    } else {
      reset(initialValues);
    }

    queueMicrotask(() => setRestoredKey(key));
  }, [applicantType, correction, correctionFixture, draft, hydrated, initialValues, personaId, reset, restoredKey, scenario, tr, trigger]);

  useEffect(() => {
    if (!hydrated || !personaId || personaId === CAREU_PERSONA_ID || submittedDraft || scenario === "invalid_form") return;
    const parsed = schema.safeParse(formValues);
    if (!parsed.success) return;
    const timer = window.setTimeout(() => {
      saveDraft(personaId, { ...parsed.data, updatedAt: new Date().toISOString() });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [formValues, hydrated, personaId, saveDraft, schema, scenario, submittedDraft]);

  useEffect(() => {
    if (!hydrated || !personaId || personaId === CAREU_PERSONA_ID || scenario !== "success" || successPrepared) return;
    const type = applicantTypeFrom(applicantType);
    const values: SellerApplicationFormValues = {
      ...EMPTY_SELLER_APPLICATION,
      type,
      fullName: "Demo Seller",
      phone: "01712345678",
      email: "seller@example.com",
      address: "Dhaka, Bangladesh",
      ...(type === "business" ? { businessName: "Demo Business", tradeLicense: "TRAD-2026-0001" } : {}),
    };
    const result = submitApplication(personaId, { ...values, updatedAt: new Date().toISOString() });
    queueMicrotask(() => {
      if (result.ok) setSubmittedDraft(result.data);
      else setFailure(tr(result.error.messageKey));
      setSuccessPrepared(true);
    });
  }, [applicantType, hydrated, personaId, scenario, submitApplication, successPrepared, tr]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("application.eyebrow")}
      title={tr("application.title")}
      description={tr("application.intro")}
    />
  );

  if (!hydrated || !personaId || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={8} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={8} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  if (personaId === CAREU_PERSONA_ID) {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} title={tr("firstPartyBadge")} />
      </div>
    );
  }

  if (submittedDraft) {
    return (
      <div className="space-y-6">
        {header}
        <CardShell className="border-emerald-500/30">
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <p className="text-base font-semibold">{tr("application.successTitle")}</p>
              <p className="text-sm text-muted-foreground">{tr("application.successMessage")}</p>
            </div>
            <Link href={withLocale(locale, "/seller/status?status=submitted")} className={buttonVariants({ size: "sm" })}>
              {tr("application.viewStatus")}
            </Link>
          </CardContent>
        </CardShell>
      </div>
    );
  }

  const onSubmit = (values: SellerApplicationFormOutput) => {
    if (!personaId) return;
    setSubmitting(true);
    setFailure(null);
    if (scenario === "submit_failed") {
      setSubmitting(false);
      setFailure(tr("application.submitFailedMessage"));
      return;
    }
    const result = submitApplication(personaId, { ...values, updatedAt: new Date().toISOString() });
    setSubmitting(false);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSubmittedDraft(result.data);
  };

  const failureTitle = scenario === "submit_failed" ? tr("application.submitFailedTitle") : tr("application.invalidFormHint");
  const correctionReason = correctionFixture ? pickCorrectionReason(correctionFixture, locale) : null;

  return (
    <div className="space-y-6">
      {header}

      <DetailShell>
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("application.typeTitle")}</h2>
          </CardHeader>
          <CardContent className="space-y-5">
            {correctionFixture ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {correctionFixture.rejectionReason ? tr("status.rejectionReason") : tr("status.reviewNotes")}
                </p>
                <InlineHint tone="error">{correctionReason}</InlineHint>
              </div>
            ) : null}

            {failure ? (
              <div role="alert">
                <InlineHint tone="error">{failure}</InlineHint>
                <p className="mt-1 text-sm font-medium">{failureTitle}</p>
              </div>
            ) : null}

            <form
              className="space-y-5"
              noValidate
              onSubmit={(event) => {
                void handleSubmit(onSubmit, () => setFailure(tr("application.invalidFormHint")))(event);
              }}
            >
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{tr("application.typeTitle")}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["individual", "business"] as const).map((value) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-xl border p-3 text-sm",
                        activeType === value ? "border-ring bg-muted/40" : "border-input",
                      )}
                    >
                      <input type="radio" value={value} {...register("type")} className="mt-1" />
                      <span className="space-y-1">
                        <span className="block font-medium">{tr(`application.${value}`)}</span>
                        <span className="block text-xs text-muted-foreground">{tr(`application.${value}Hint`)}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold">{tr("application.fieldsTitle")}</h3>
                <FormField label={tr("application.fullName")} htmlFor="seller-full-name" error={errors.fullName?.message}>
                  <input
                    id="seller-full-name"
                    {...register("fullName")}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? "seller-full-name-error" : undefined}
                    className={cn(inputClass, errors.fullName && "border-destructive")}
                  />
                </FormField>
                <FormField
                  label={tr("application.phone")}
                  htmlFor="seller-phone"
                  help={tr("application.phoneHelp")}
                  error={errors.phone?.message}
                >
                  <input
                    id="seller-phone"
                    inputMode="tel"
                    {...register("phone")}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "seller-phone-error" : "seller-phone-help"}
                    className={cn(inputClass, errors.phone && "border-destructive")}
                  />
                </FormField>
                <FormField label={tr("application.email")} htmlFor="seller-email" error={errors.email?.message}>
                  <input
                    id="seller-email"
                    type="email"
                    {...register("email")}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "seller-email-error" : undefined}
                    className={cn(inputClass, errors.email && "border-destructive")}
                  />
                </FormField>

                {activeType === "business" ? (
                  <>
                    <FormField label={tr("application.businessName")} htmlFor="seller-business-name" error={errors.businessName?.message}>
                      <input
                        id="seller-business-name"
                        {...register("businessName")}
                        aria-invalid={Boolean(errors.businessName)}
                        aria-describedby={errors.businessName ? "seller-business-name-error" : undefined}
                        className={cn(inputClass, errors.businessName && "border-destructive")}
                      />
                    </FormField>
                    <FormField label={tr("application.tradeLicense")} htmlFor="seller-trade-license" error={errors.tradeLicense?.message}>
                      <input
                        id="seller-trade-license"
                        {...register("tradeLicense")}
                        aria-invalid={Boolean(errors.tradeLicense)}
                        aria-describedby={errors.tradeLicense ? "seller-trade-license-error" : undefined}
                        className={cn(inputClass, errors.tradeLicense && "border-destructive")}
                      />
                    </FormField>
                  </>
                ) : null}

                <FormField label={tr("application.address")} htmlFor="seller-address" error={errors.address?.message}>
                  <textarea
                    id="seller-address"
                    rows={3}
                    {...register("address")}
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? "seller-address-error" : undefined}
                    className={cn(inputClass, "h-auto py-2", errors.address && "border-destructive")}
                  />
                </FormField>

                {activeType === "business" ? (
                  <FormField
                    label={tr("application.taxId")}
                    htmlFor="seller-tax-id"
                    help={tr("application.taxIdHelp")}
                  >
                    <input id="seller-tax-id" {...register("taxId")} className={inputClass} />
                  </FormField>
                ) : null}
              </div>

              <button type="submit" className={buttonVariants()} disabled={submitting}>
                {submitting ? tr("application.submitting") : tr("application.submit")}
              </button>
            </form>
          </CardContent>
        </CardShell>

        <Stack>
          <CardShell>
            <CardHeader className="space-y-1">
              <h2 className="text-base font-semibold">{tr("application.documentsTitle")}</h2>
              <p className="text-sm text-muted-foreground">{tr("application.documentsIntro")}</p>
            </CardHeader>
            <CardContent>
              <SellerDocumentChecklist locale={locale} type={activeType} scenario={checklistScenario} />
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}

function pickCorrectionReason(fixture: MockSellerApplication, locale: Locale): string {
  return pickText(fixture.rejectionReason ?? fixture.reviewNotes, locale);
}
