"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardContent, CardHeader, CardShell, DetailShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type { SellerSetupScenario } from "@/lib/mock/seller";
import { createShopSetupSchema, type ShopSetupFormOutput, type ShopSetupFormValues } from "@/lib/store/seller/schemas";
import type { SellerShopSetupDraft } from "@/lib/store/seller/types";
import { useSellerPersonaId, useSellerStore, useSellerStoreActions, useSellerStoreHydrated } from "@/lib/store/seller/hooks";
import { SellerFirstPartyNotice } from "./SellerFirstPartyNotice";
import { SellerPageHeader } from "./SellerShell";
import { SellerScenarioState } from "./SellerScenarioState";

const CAREU_PERSONA_ID = "persona-careu-shop-staff";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SellerSetupView({ locale, scenario }: { locale: Locale; scenario: SellerSetupScenario }) {
  const t = useTranslations("Seller");
  const tr = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const hydrated = useSellerStoreHydrated();
  const personaId = useSellerPersonaId();
  const storedShop = useSellerStore((state) => state.shopSetup);
  const { saveShopSetup } = useSellerStoreActions();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [restoredKey, setRestoredKey] = useState<string | null>(null);
  const activeScenario = errorDismissed && scenario === "error" ? "default" : scenario;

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
  const schema = useMemo(() => createShopSetupSchema(validationMessages), [validationMessages]);

  const defaultType = personaId === CAREU_PERSONA_ID ? "careu" : "third_party";
  const defaultValues = useMemo<ShopSetupFormValues>(
    () => ({ name: "", slug: "", type: defaultType }),
    [defaultType],
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ShopSetupFormValues, unknown, ShopSetupFormOutput>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onBlur",
  });

  useWatch({ control, defaultValue: defaultValues });

  useEffect(() => {
    if (!hydrated || !personaId) return;
    const key = `${personaId}:${scenario}:${storedShop?.shopId ?? ""}`;
    if (restoredKey === key) return;
    if (storedShop) {
      reset({ name: storedShop.name, slug: storedShop.slug, type: storedShop.type });
    } else {
      reset({ name: "", slug: "", type: personaId === CAREU_PERSONA_ID ? "careu" : "third_party" });
    }
    queueMicrotask(() => setRestoredKey(key));
  }, [hydrated, personaId, reset, restoredKey, scenario, storedShop]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("setup.eyebrow")}
      title={tr("setup.title")}
      description={tr("setup.intro")}
    />
  );

  if (!hydrated || !personaId || activeScenario === "loading") {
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

  const shopExists = activeScenario === "shop_exists" || Boolean(storedShop);
  const createdShop = storedShop;

  if (personaId === CAREU_PERSONA_ID) {
    return (
      <div className="space-y-6">
        {header}
        <SellerFirstPartyNotice locale={locale} title={tr("setup.firstPartyTitle")} body={tr("setup.firstPartyBody")} />
      </div>
    );
  }

  if (createdShop) {
    return <CreatedShopSummary locale={locale} shop={createdShop} />;
  }

  if (shopExists) {
    return (
      <div className="space-y-6">
        {header}
        <CardShell className="border-destructive/30">
          <CardContent className="space-y-3" role="alert">
            <p className="text-base font-semibold">{tr("states.errorTitle")}</p>
            <p className="text-sm text-muted-foreground">{tr("setup.shopExistsMessage")}</p>
            <Link href={withLocale(locale, "/seller/status")} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {tr("setup.backToStatus")}
            </Link>
          </CardContent>
        </CardShell>
      </div>
    );
  }

  const onSubmit = (values: ShopSetupFormOutput) => {
    if (!personaId) return;
    setSubmitting(true);
    setFailure(null);
    const result = saveShopSetup(personaId, values);
    setSubmitting(false);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
    }
  };

  return (
    <div className="space-y-6">
      {header}

      <DetailShell>
        <CardShell>
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("setup.title")}</h2>
          </CardHeader>
          <CardContent className="space-y-5">
            {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
            <form
              className="space-y-5"
              noValidate
              onSubmit={(event) => {
                void handleSubmit(onSubmit, () => setFailure(tr("setup.invalidFormHint")))(event);
              }}
            >
              <FormField label={tr("setup.nameLabel")} htmlFor="shop-name" help={tr("setup.nameHelp")} error={errors.name?.message}>
                <input
                  id="shop-name"
                  {...register("name")}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "shop-name-error" : "shop-name-help"}
                  className={cn(inputClass, errors.name && "border-destructive")}
                />
              </FormField>
              <FormField label={tr("setup.slugLabel")} htmlFor="shop-slug" help={tr("setup.slugHelp")} error={errors.slug?.message}>
                <input
                  id="shop-slug"
                  {...register("slug")}
                  aria-invalid={Boolean(errors.slug)}
                  aria-describedby={errors.slug ? "shop-slug-error" : "shop-slug-help"}
                  className={cn(inputClass, errors.slug && "border-destructive")}
                />
              </FormField>
              <FormField label={tr("setup.typeLabel")} htmlFor="shop-type">
                <div className="flex items-center gap-2 rounded-md border border-input bg-muted/30 px-3 py-2 text-sm">
                  <input id="shop-type" type="hidden" value="third_party" {...register("type")} />
                  <Badge variant="outline">{tr("setup.thirdParty")}</Badge>
                  <span className="text-muted-foreground">{tr("setup.typeNote")}</span>
                </div>
              </FormField>
              <button type="submit" className={buttonVariants()} disabled={submitting}>
                {submitting ? tr("setup.saving") : tr("setup.save")}
              </button>
            </form>
          </CardContent>
        </CardShell>

        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("setup.nextTitle")}</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">{tr("setup.nextBody")}</p>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}

function CreatedShopSummary({ locale, shop }: { locale: Locale; shop: SellerShopSetupDraft }) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  return (
    <div className="space-y-6">
      <SellerPageHeader
        eyebrow={tr("setup.eyebrow")}
        title={tr("setup.successTitle")}
        description={tr("setup.successMessage")}
      />
      <DetailShell>
        <CardShell className="border-emerald-500/30">
          <CardHeader>
            <h2 className="text-base font-semibold">{tr("setup.summaryTitle")}</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="font-medium">{tr("setup.nameLabel")}:</span> {shop.name}</p>
            <p><span className="font-medium">{tr("setup.slugLabel")}:</span> {shop.slug}</p>
            <p><span className="font-medium">{tr("setup.typeLabel")}:</span> {tr(shop.type === "careu" ? "setup.careu" : "setup.thirdParty")}</p>
            <p><span className="font-medium">{tr("setup.shopIdLabel")}:</span> {shop.shopId}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href={withLocale(locale, "/seller/dashboard")} className={buttonVariants({ size: "sm" })}>
                {tr("setup.goDashboard")}
              </Link>
              <Link href={withLocale(locale, "/seller/status")} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {tr("setup.backToStatus")}
              </Link>
            </div>
          </CardContent>
        </CardShell>
        <Stack>
          <CardShell>
            <CardHeader>
              <h2 className="text-base font-semibold">{tr("setup.nextTitle")}</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">{tr("setup.nextBody")}</p>
            </CardContent>
          </CardShell>
        </Stack>
      </DetailShell>
    </div>
  );
}
