"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardContent, CardHeader, CardShell, DetailShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getSellerScenario } from "@/lib/mock/seller";
import {
  createShopProfileSchema,
  type ShopProfileFormOutput,
  type ShopProfileFormValues,
} from "@/lib/store/seller/schemas";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import {
  useSellerShopAccess,
  useSellerShopActions,
  useSellerShopId,
  useSellerShopReady,
  useSellerShopStore,
} from "@/lib/store/seller/shop-hooks";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SellerProfileView({
  locale,
  scenario,
}: {
  locale: Locale;
  scenario?: string | string[] | null;
}) {
  const t = useTranslations("Seller");
  const tr = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const ready = useSellerShopReady();
  const personaId = useSellerPersonaId();
  const access = useSellerShopAccess();
  const shopId = useSellerShopId();
  const profile = useSellerShopStore((state) => state.profile);
  const { saveProfile } = useSellerShopActions();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [restoredKey, setRestoredKey] = useState<string | null>(null);
  const requestedScenario = getSellerScenario(scenario);
  const activeScenario = errorDismissed && requestedScenario === "error" ? "default" : requestedScenario;

  const validationMessages = useMemo(
    () => ({
      shopNameRequired: tr("validation.shopNameRequired"),
      shopNameMax: tr("validation.shopNameMax"),
      slugRequired: tr("validation.slugRequired"),
      slugPattern: tr("validation.slugPattern"),
      contactNameRequired: tr("validation.contactNameRequired"),
      contactNameMax: tr("validation.contactNameMax"),
      profileEmailRequired: tr("validation.profileEmailRequired"),
      profileEmailPattern: tr("validation.profileEmailPattern"),
      profilePhoneRequired: tr("validation.profilePhoneRequired"),
      profilePhonePattern: tr("validation.profilePhonePattern"),
      shopAddressRequired: tr("validation.shopAddressRequired"),
      shopAddressMax: tr("validation.shopAddressMax"),
      staffNameRequired: tr("validation.staffNameRequired"),
      staffNameMax: tr("validation.staffNameMax"),
      shopRoleInvalid: tr("validation.shopRoleInvalid"),
    }),
    [tr],
  );
  const schema = useMemo(() => createShopProfileSchema(validationMessages), [validationMessages]);
  const defaultValues = useMemo<ShopProfileFormValues>(
    () => ({
      name: profile?.name ?? "",
      slug: profile?.slug ?? "",
      contactName: profile?.contactName ?? "",
      email: profile?.email ?? "",
      phone: profile?.phone ?? "",
      address: profile?.address ?? "",
    }),
    [profile],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShopProfileFormValues, unknown, ShopProfileFormOutput>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onBlur",
  });

  useEffect(() => {
    if (!ready || !personaId) return;
    const key = `${personaId}:${activeScenario}:${profile?.updatedAt ?? "empty"}`;
    if (restoredKey === key) return;
    reset(defaultValues);
    queueMicrotask(() => setRestoredKey(key));
  }, [activeScenario, defaultValues, personaId, profile?.updatedAt, ready, reset, restoredKey]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("profile.eyebrow")}
      title={tr("profile.title")}
      description={tr("profile.intro")}
    />
  );

  if (!ready || !personaId || !shopId || !access || activeScenario === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="loading" rows={6} />
      </div>
    );
  }

  if (activeScenario === "error") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="error" rows={6} onRetry={() => setErrorDismissed(true)} />
      </div>
    );
  }

  if (activeScenario === "empty" || !profile) {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={5} />
      </div>
    );
  }

  const canEdit = access === "owner";

  if (access === "first_party") {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} body={tr("profile.firstPartyNote")} />
        <ProfileDetails profile={profile} tr={tr} />
      </div>
    );
  }

  const onSubmit = (values: ShopProfileFormOutput) => {
    setSubmitting(true);
    setFailure(null);
    setSaved(false);
    const result = saveProfile(personaId, {
      ...values,
      updatedAt: new Date().toISOString(),
    });
    setSubmitting(false);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      {header}

      {!canEdit ? (
        <p className="rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground" role="note">
          {tr("profile.readOnlyNote")}
        </p>
      ) : null}

      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}

      {saved ? <SuccessState title={tr("profile.savedTitle")} message={tr("profile.savedMessage")} /> : null}

      <DetailShell>
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("profile.detailsTitle")}</h2>
          </CardHeader>
          <CardContent className="space-y-5">
            {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
            {canEdit ? (
              <form
                className="space-y-5"
                noValidate
                onSubmit={(event) => {
                  void handleSubmit(onSubmit, () => setFailure(tr("profile.invalidFormHint")))(event);
                }}
              >
                <FormField label={tr("profile.nameLabel")} htmlFor="profile-name" help={tr("profile.nameHelp")} error={errors.name?.message}>
                  <input
                    id="profile-name"
                    {...register("name")}
                    aria-invalid={Boolean(errors.name)}
                    className={cn(inputClass, errors.name && "border-destructive")}
                  />
                </FormField>
                <FormField label={tr("profile.slugLabel")} htmlFor="profile-slug" help={tr("profile.slugHelp")} error={errors.slug?.message}>
                  <input
                    id="profile-slug"
                    {...register("slug")}
                    aria-invalid={Boolean(errors.slug)}
                    className={cn(inputClass, errors.slug && "border-destructive")}
                  />
                </FormField>
                <div className="space-y-4 border-t pt-5">
                  <h3 className="text-sm font-semibold">{tr("profile.contactTitle")}</h3>
                  <FormField label={tr("profile.contactNameLabel")} htmlFor="profile-contact" error={errors.contactName?.message}>
                    <input
                      id="profile-contact"
                      {...register("contactName")}
                      aria-invalid={Boolean(errors.contactName)}
                      className={cn(inputClass, errors.contactName && "border-destructive")}
                    />
                  </FormField>
                  <FormField label={tr("profile.emailLabel")} htmlFor="profile-email" error={errors.email?.message}>
                    <input
                      id="profile-email"
                      type="email"
                      {...register("email")}
                      aria-invalid={Boolean(errors.email)}
                      className={cn(inputClass, errors.email && "border-destructive")}
                    />
                  </FormField>
                  <FormField label={tr("profile.phoneLabel")} htmlFor="profile-phone" error={errors.phone?.message}>
                    <input
                      id="profile-phone"
                      type="tel"
                      {...register("phone")}
                      aria-invalid={Boolean(errors.phone)}
                      className={cn(inputClass, errors.phone && "border-destructive")}
                    />
                  </FormField>
                </div>
                <div className="space-y-4 border-t pt-5">
                  <h3 className="text-sm font-semibold">{tr("profile.addressTitle")}</h3>
                  <FormField label={tr("profile.addressLabel")} htmlFor="profile-address" error={errors.address?.message}>
                    <textarea
                      id="profile-address"
                      {...register("address")}
                      aria-invalid={Boolean(errors.address)}
                      className={cn(textareaClass, errors.address && "border-destructive")}
                    />
                  </FormField>
                </div>
                <button type="submit" className={buttonVariants()} disabled={submitting}>
                  {submitting ? tr("profile.saving") : tr("profile.save")}
                </button>
              </form>
            ) : (
              <ProfileDetails profile={profile} tr={tr} />
            )}
          </CardContent>
        </CardShell>

        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("profile.updatedAtLabel")}</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">{profile.updatedAt}</p>
              <Badge variant="outline">{access === "owner" ? tr("roles.owner") : tr("roles.staff")}</Badge>
            </CardContent>
          </CardShell>
          <CardShell>
            <CardContent className="space-y-3">
              <p className="text-sm leading-relaxed text-muted-foreground">{tr("prototypeNote")}</p>
              <a href={withLocale(locale, "/seller/dashboard")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {tr("nav.dashboard")}
              </a>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}

function ProfileDetails({
  profile,
  tr,
}: {
  profile: { name: string; slug: string; contactName: string; email: string; phone: string; address: string; updatedAt: string };
  tr: (key: string) => string;
}) {
  const rows = [
    { label: tr("profile.nameLabel"), value: profile.name },
    { label: tr("profile.slugLabel"), value: profile.slug },
    { label: tr("profile.contactNameLabel"), value: profile.contactName },
    { label: tr("profile.emailLabel"), value: profile.email },
    { label: tr("profile.phoneLabel"), value: profile.phone },
    { label: tr("profile.addressLabel"), value: profile.address },
  ] as const;
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1 rounded-xl border bg-muted/30 p-3">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{row.label}</dt>
          <dd className="break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
