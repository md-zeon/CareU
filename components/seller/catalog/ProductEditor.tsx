"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardContent, CardHeader, CardShell, DetailShell, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import { bdtToPoisha } from "@/lib/money/poisha";
import { getMockCatalogOptions } from "@/lib/mock/catalog";
import type { MockMediaPlaceholder } from "@/lib/mock/catalog";
import {
  createCatalogEditorSchema,
  type SellerCatalogFormValues,
  type SellerCatalogValidationMessages,
} from "@/lib/store/seller/catalog-schemas";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerCatalogActions, useSellerCatalogAccess } from "@/lib/store/seller/catalog-hooks";
import type { SellerCatalogDraftInput } from "@/lib/store/seller/catalog-types";
import { SellerFirstPartyNotice } from "../SellerFirstPartyNotice";
import { formatMoney, mediaAltTextFor, type CatalogTranslator } from "./catalog-helpers";
import { MediaPlaceholderGrid } from "./MediaPlaceholderGrid";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

type EditorIntent = "save" | "submit";

export function ProductEditor({
  locale,
  draft,
  placeholders,
  canEdit,
}: {
  locale: Locale;
  draft: SellerCatalogDraftInput;
  placeholders: MockMediaPlaceholder[];
  canEdit: boolean;
}) {
  const t = useTranslations("Seller");
  const tr: CatalogTranslator = useCallback((key: string) => t(key as Parameters<typeof t>[0]), [t]);
  const personaId = useSellerPersonaId();
  const access = useSellerCatalogAccess();
  const { saveDraft, submitDraft } = useSellerCatalogActions();
  const options = useMemo(() => getMockCatalogOptions(), []);
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restoredKey, setRestoredKey] = useState<string | null>(null);

  const validationMessages = useMemo<SellerCatalogValidationMessages>(
    () => ({
      titleRequired: tr("validation.catalogTitleRequired"),
      titleMax: tr("validation.catalogTitleMax"),
      slugRequired: tr("validation.catalogSlugRequired"),
      slugPattern: tr("validation.catalogSlugPattern"),
      descriptionRequired: tr("validation.catalogDescriptionRequired"),
      categoryRequired: tr("validation.catalogCategoryRequired"),
      skuRequired: tr("validation.catalogSkuRequired"),
      variantTitleRequired: tr("validation.catalogVariantTitleRequired"),
      priceRequired: tr("validation.catalogPriceRequired"),
      pricePattern: tr("validation.catalogPricePattern"),
      stockRequired: tr("validation.catalogStockRequired"),
      stockPattern: tr("validation.catalogStockPattern"),
      variantsRequired: tr("validation.catalogVariantsRequired"),
      invalidProductKind: tr("validation.catalogProductKindInvalid"),
      invalidReviewState: tr("validation.catalogReviewStateInvalid"),
      stockDeltaRequired: tr("validation.stockDeltaRequired"),
      stockDeltaPattern: tr("validation.stockDeltaPattern"),
    }),
    [tr],
  );
  const schema = useMemo(() => createCatalogEditorSchema(validationMessages), [validationMessages]);

  const defaultValues = useMemo<SellerCatalogFormValues>(
    () => ({
      productKind: draft.productKind,
      title: draft.title,
      slug: draft.slug,
      description: draft.description,
      categoryId: draft.categoryId,
      brandId: draft.brandId,
      attributeKey: draft.attributeKey,
      attributeValue: draft.attributeValue,
      claimLabel: draft.claimLabel,
      mediaAltText: mediaAltTextFor(placeholders, draft, locale),
      variants: draft.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        title: variant.title,
        priceTaka: Number(BigInt(variant.pricePoisha) / 100n),
        stockQuantity: variant.stockQuantity,
      })),
    }),
    [draft, locale, placeholders],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SellerCatalogFormValues, unknown, SellerCatalogFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onBlur",
  });
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });
  const productKind = useWatch({ control, name: "productKind" });
  const mediaAltText = useWatch({ control, name: "mediaAltText" }) ?? defaultValues.mediaAltText;

  useEffect(() => {
    const key = `${draft.id}:${locale}`;
    if (restoredKey === key) return;
    queueMicrotask(() => {
      reset(defaultValues);
      setFailure(null);
      setSaved(false);
      setSubmitted(false);
      setRestoredKey(key);
    });
  }, [defaultValues, draft.id, locale, reset, restoredKey]);

  useEffect(() => {
    if (productKind === "simple" && fields.length > 1) {
      setValue("variants", fields.slice(0, 1));
    }
  }, [fields, productKind, setValue]);

  const onSubmit = (values: SellerCatalogFormValues, intent: EditorIntent) => {
    if (!personaId || !canEdit) return;
    setBusy(true);
    setFailure(null);
    setSaved(false);
    setSubmitted(false);

    const nextDraft: SellerCatalogDraftInput = {
      ...draft,
      productKind: values.productKind,
      title: values.title,
      slug: values.slug,
      description: values.description,
      categoryId: values.categoryId,
      brandId: values.brandId,
      attributeKey: values.attributeKey,
      attributeValue: values.attributeValue,
      claimLabel: values.claimLabel,
      mediaAltText: { ...draft.mediaAltText, ...values.mediaAltText },
      variants: values.variants.map((variant) => {
        const existing = draft.variants.find((item) => item.id === variant.id);
        return {
          id: variant.id,
          sku: variant.sku,
          title: variant.title,
          pricePoisha: Number(bdtToPoisha(variant.priceTaka)),
          ...(existing?.compareAtPricePoisha !== undefined
            ? { compareAtPricePoisha: existing.compareAtPricePoisha }
            : {}),
          stockQuantity: variant.stockQuantity,
        };
      }),
      updatedAt: new Date().toISOString(),
    };

    const result = saveDraft(personaId, nextDraft);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      setBusy(false);
      return;
    }

    if (intent === "submit") {
      const submittedResult = submitDraft(personaId, result.data.id);
      if (!submittedResult.ok) {
        setFailure(tr(submittedResult.error.messageKey));
        setBusy(false);
        return;
      }
      setSubmitted(true);
    } else {
      setSaved(true);
    }
    setBusy(false);
  };

  const editable =
    canEdit && personaId && access !== null ? (
      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          void handleSubmit((values) => onSubmit(values, "save"), () => setFailure(tr("catalog.draft.invalidFormHint")))(event);
        }}
      >
        {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={tr("catalog.titleLabel")} htmlFor="catalog-title" error={errors.title?.message}>
            <input id="catalog-title" {...register("title")} aria-invalid={Boolean(errors.title)} className={cn(inputClass, errors.title && "border-destructive")} />
          </FormField>
          <FormField label={tr("catalog.slugLabel")} htmlFor="catalog-slug" error={errors.slug?.message}>
            <input id="catalog-slug" {...register("slug")} aria-invalid={Boolean(errors.slug)} className={cn(inputClass, errors.slug && "border-destructive")} />
          </FormField>
        </div>
        <FormField label={tr("catalog.descriptionLabel")} htmlFor="catalog-description" error={errors.description?.message}>
          <textarea id="catalog-description" {...register("description")} aria-invalid={Boolean(errors.description)} className={cn(textareaClass, errors.description && "border-destructive")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={tr("catalog.categoryLabel")} htmlFor="catalog-category" error={errors.categoryId?.message}>
            <select id="catalog-category" {...register("categoryId")} aria-invalid={Boolean(errors.categoryId)} className={cn(inputClass, errors.categoryId && "border-destructive")}>
              <option value="">{tr("catalog.categoryPlaceholder")}</option>
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>{locale === "bn" ? category.label.bn : category.label.en}</option>
              ))}
            </select>
          </FormField>
          <FormField label={tr("catalog.brandLabel")} htmlFor="catalog-brand">
            <select id="catalog-brand" {...register("brandId")} className={inputClass}>
              <option value={options.noBrandId}>{tr("catalog.noBrand")}</option>
              {options.brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{locale === "bn" ? brand.label.bn : brand.label.en}</option>
              ))}
            </select>
          </FormField>
          <FormField label={tr("catalog.attributeLabel")} htmlFor="catalog-attribute">
            <select id="catalog-attribute" {...register("attributeKey")} className={inputClass}>
              <option value="">{tr("catalog.noAttribute")}</option>
              {options.attributeKeys.map((attribute) => (
                <option key={attribute.id} value={attribute.id}>{locale === "bn" ? attribute.label.bn : attribute.label.en}</option>
              ))}
            </select>
          </FormField>
          <FormField label={tr("catalog.attributeValueLabel")} htmlFor="catalog-attribute-value">
            <input id="catalog-attribute-value" {...register("attributeValue")} className={inputClass} />
          </FormField>
          <FormField label={tr("catalog.claimLabel")} htmlFor="catalog-claim" help={tr("catalog.claimNote")} className="sm:col-span-2">
            <input id="catalog-claim" {...register("claimLabel")} className={inputClass} />
          </FormField>
        </div>

        <div className="space-y-4 border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">{tr("catalog.variantsTitle")}</h3>
            <div className="flex flex-wrap gap-2">
              {(["simple", "variant"] as const).map((kind) => (
                <label key={kind} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm has-checked:bg-primary/10">
                  <input type="radio" value={kind} {...register("productKind")} className="size-4" />
                  {tr(`catalog.productKinds.${kind}`)}
                </label>
              ))}
            </div>
          </div>
          {errors.variants?.root?.message ? <InlineHint tone="error">{errors.variants.root.message}</InlineHint> : null}
          {fields.map((field, index) => (
            <div key={field.id} className="grid gap-3 rounded-xl border bg-muted/20 p-3 sm:grid-cols-2">
              <FormField label={tr("catalog.variantTitleLabel")} htmlFor={`variant-title-${index}`} error={errors.variants?.[index]?.title?.message}>
                <input
                  id={`variant-title-${index}`}
                  {...register(`variants.${index}.title`)}
                  aria-invalid={Boolean(errors.variants?.[index]?.title)}
                  className={cn(inputClass, errors.variants?.[index]?.title && "border-destructive")}
                />
              </FormField>
              <FormField label={tr("catalog.skuLabel")} htmlFor={`variant-sku-${index}`} error={errors.variants?.[index]?.sku?.message}>
                <input
                  id={`variant-sku-${index}`}
                  {...register(`variants.${index}.sku`)}
                  aria-invalid={Boolean(errors.variants?.[index]?.sku)}
                  className={cn(inputClass, errors.variants?.[index]?.sku && "border-destructive")}
                />
              </FormField>
              <FormField label={tr("catalog.priceLabel")} htmlFor={`variant-price-${index}`} help={tr("catalog.priceHelp")} error={errors.variants?.[index]?.priceTaka?.message}>
                <input
                  id={`variant-price-${index}`}
                  type="number"
                  step="1"
                  {...register(`variants.${index}.priceTaka`, { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.variants?.[index]?.priceTaka)}
                  className={cn(inputClass, errors.variants?.[index]?.priceTaka && "border-destructive")}
                />
              </FormField>
              <FormField label={tr("catalog.stockLabel")} htmlFor={`variant-stock-${index}`} error={errors.variants?.[index]?.stockQuantity?.message}>
                <input
                  id={`variant-stock-${index}`}
                  type="number"
                  step="1"
                  {...register(`variants.${index}.stockQuantity`, { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.variants?.[index]?.stockQuantity)}
                  className={cn(inputClass, errors.variants?.[index]?.stockQuantity && "border-destructive")}
                />
              </FormField>
              {productKind === "variant" ? (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {tr("catalog.removeVariant")}
                </button>
              ) : null}
            </div>
          ))}
          {productKind === "variant" ? (
            <button
              type="button"
              onClick={() => append({ id: `variant-${Date.now()}`, sku: "", title: "", priceTaka: 0, stockQuantity: 0 })}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {tr("catalog.addVariant")}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 border-t pt-5">
          <button type="submit" className={buttonVariants()} disabled={busy}>
            {busy ? tr("catalog.saving") : tr("catalog.save")}
          </button>
          <button
            type="button"
            className={buttonVariants({ variant: "outline" })}
            disabled={busy}
            onClick={() => {
              void handleSubmit((values) => onSubmit(values, "submit"), () => setFailure(tr("catalog.draft.invalidFormHint")))();
            }}
          >
            {tr("catalog.submit")}
          </button>
        </div>
      </form>
    ) : (
      <DraftDetails draft={draft} tr={tr} locale={locale} />
    );

  return (
    <DetailShell>
      <div className="space-y-4">
        <CardShell>
          <CardHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{tr("catalog.editTitle")}</h3>
              <Badge variant="outline">{tr(`catalog.productKinds.${draft.productKind}`)}</Badge>
              <Badge variant="secondary">{tr(`catalog.reviewLabels.${draft.reviewState}`)}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{tr("catalog.editIntro")}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {!canEdit ? <InlineHint>{tr("catalog.readOnlyNote")}</InlineHint> : null}
            {access === "first_party" ? (
              <SellerFirstPartyNotice locale={locale} body={tr("catalog.firstPartyNote")} />
            ) : null}
            {saved ? <SuccessState title={tr("catalog.savedTitle")} message={tr("catalog.savedMessage")} /> : null}
            {submitted ? <SuccessState title={tr("catalog.submittedTitle")} message={tr("catalog.submittedMessage")} /> : null}
            {editable}
          </CardContent>
        </CardShell>
        <MediaPlaceholderGrid
          locale={locale}
          placeholders={placeholders}
          altText={mediaAltText}
          readOnly={!canEdit}
          tr={tr}
          onAltTextChange={(id, value) => setValue(`mediaAltText.${id}`, value)}
        />
      </div>
      <Stack>
        <CardShell>
          <CardHeader>
            <h3 className="text-base font-semibold">{tr("catalog.moderationTitle")}</h3>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">{tr("catalog.sensitiveEditNote")}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{tr("catalog.untrustedNote")}</p>
            <InlineHint>{tr("catalog.noPolicyNumbersNote")}</InlineHint>
          </CardContent>
        </CardShell>
      </Stack>
    </DetailShell>
  );
}

function DraftDetails({ draft, tr, locale }: { draft: SellerCatalogDraftInput; tr: CatalogTranslator; locale: Locale }) {
  const rows = [
    { label: tr("catalog.titleLabel"), value: draft.title },
    { label: tr("catalog.slugLabel"), value: draft.slug },
    { label: tr("catalog.categoryLabel"), value: draft.categoryId },
    { label: tr("catalog.attributeValueLabel"), value: draft.attributeValue },
    { label: tr("catalog.claimLabel"), value: draft.claimLabel },
  ];
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{row.label}</dt>
            <dd className="break-words text-sm">{row.value || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="space-y-2">
        <h4 className="text-sm font-semibold">{tr("catalog.variantsTitle")}</h4>
        {draft.variants.map((variant) => (
          <div key={variant.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 p-3 text-sm">
            <span className="font-medium">{variant.title}</span>
            <Badge variant="outline">{variant.sku}</Badge>
            <span>{formatMoney(variant.pricePoisha, locale)}</span>
            <span className="text-muted-foreground">{tr("catalog.stockLabel")}: {variant.stockQuantity}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
