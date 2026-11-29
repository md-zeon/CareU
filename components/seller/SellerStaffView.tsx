"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CardContent, CardHeader, CardShell, DetailShell, ListShell, ListItem, Stack } from "@/components/storefront/primitives";
import { FormField, InlineHint, SuccessState } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import type { ShopRoleKey } from "@/lib/authz/roles";
import { getSellerScenario } from "@/lib/mock/seller";
import { SHOP_ROLE_KEYS } from "@/lib/mock/shops/types";
import {
  createStaffInviteSchema,
  type StaffInviteFormOutput,
  type StaffInviteFormValues,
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

type ActionSuccess = { title: string; message: string } | null;

export function SellerStaffView({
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
  const staff = useSellerShopStore((state) => state.staff);
  const { inviteStaff, changeStaffRole, removeStaff } = useSellerShopActions();
  const [failure, setFailure] = useState<string | null>(null);
  const [success, setSuccess] = useState<ActionSuccess>(null);
  const [errorDismissed, setErrorDismissed] = useState(false);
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
  const schema = useMemo(() => createStaffInviteSchema(validationMessages), [validationMessages]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StaffInviteFormValues, unknown, StaffInviteFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: "", roleKey: "CATALOGUE" },
    mode: "onBlur",
  });

  useEffect(() => {
    if (!ready || !personaId) return;
    reset({ displayName: "", roleKey: "CATALOGUE" });
  }, [personaId, ready, reset]);

  const header = (
    <SellerPageHeader
      eyebrow={tr("staff.eyebrow")}
      title={tr("staff.title")}
      description={tr("staff.intro")}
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

  if (activeScenario === "empty") {
    return (
      <div className="space-y-6">
        {header}
        <SellerScenarioState scenario="empty" rows={5} />
      </div>
    );
  }

  const canManage = access === "owner";
  const memberships = staff.filter((item) => item.shopId === shopId);

  const onInvite = (values: StaffInviteFormOutput) => {
    setFailure(null);
    setSuccess(null);
    const result = inviteStaff(personaId, values);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    reset({ displayName: "", roleKey: "CATALOGUE" });
    setSuccess({ title: tr("staff.invitedTitle"), message: tr("staff.invitedMessage") });
  };

  const onRoleChange = (staffId: string, roleKey: ShopRoleKey) => {
    setFailure(null);
    setSuccess(null);
    const result = changeStaffRole(personaId, staffId, roleKey);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSuccess({ title: tr("staff.roleChangedTitle"), message: tr("staff.roleChangedMessage") });
  };

  const onRemove = (staffId: string) => {
    setFailure(null);
    setSuccess(null);
    const result = removeStaff(personaId, staffId);
    if (!result.ok) {
      setFailure(tr(result.error.messageKey));
      return;
    }
    setSuccess({ title: tr("staff.removedTitle"), message: tr("staff.removedMessage") });
  };

  const membershipList = (
    <ListShell>
      {memberships.length ? (
        memberships.map((member) => (
          <ListItem key={member.id}>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium">{member.displayName}</p>
              <p className="text-xs text-muted-foreground">{member.personaId}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{tr(`staff.statusLabels.${member.status}`)}</Badge>
              {canManage && member.status !== "removed" ? (
                <select
                  aria-label={`${tr("staff.changeRoleLabel")}: ${member.displayName}`}
                  value={member.roleKey}
                  onChange={(event) => onRoleChange(member.id, event.target.value as ShopRoleKey)}
                  className={cn(inputClass, "h-9 w-auto")}
                >
                  {SHOP_ROLE_KEYS.map((role) => (
                    <option key={role} value={role}>
                      {tr(`staff.roleLabels.${role}`)}
                    </option>
                  ))}
                </select>
              ) : (
                <Badge variant="outline">{tr(`staff.roleLabels.${member.roleKey}`)}</Badge>
              )}
              {canManage && member.status !== "removed" ? (
                <button
                  type="button"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  onClick={() => onRemove(member.id)}
                >
                  {tr("staff.removeLabel")}
                </button>
              ) : null}
            </div>
          </ListItem>
        ))
      ) : (
        <ListItem>
          <p className="text-sm text-muted-foreground">{tr("states.emptyMessage")}</p>
        </ListItem>
      )}
    </ListShell>
  );

  return (
    <div className="space-y-6">
      {header}

      {access === "first_party" ? (
        <SellerFirstPartyNotice locale={locale} body={tr("staff.readOnlyNote")} />
      ) : !canManage ? (
        <p className="rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground" role="note">
          {tr("staff.readOnlyNote")}
        </p>
      ) : null}

      {activeScenario === "success" ? (
        <SuccessState title={tr("states.successTitle")} message={tr("states.successMessage")} />
      ) : null}
      {success ? <SuccessState title={success.title} message={success.message} /> : null}

      <DetailShell>
        <Stack>
          <CardShell>
            <CardHeader className="space-y-1">
              <h2 className="text-base font-semibold">{tr("staff.listTitle")}</h2>
              <p className="text-xs text-muted-foreground">{tr("staff.ownerNote")}</p>
            </CardHeader>
            <CardContent>{membershipList}</CardContent>
          </CardShell>
        </Stack>

        <Stack>
          {canManage ? (
            <CardShell>
              <CardHeader className="space-y-1">
                <h2 className="text-base font-semibold">{tr("staff.inviteTitle")}</h2>
                <p className="text-xs text-muted-foreground">{tr("staff.inviteIntro")}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {failure ? <InlineHint tone="error">{failure}</InlineHint> : null}
                <form
                  className="space-y-4"
                  noValidate
                  onSubmit={(event) => {
                    void handleSubmit(onInvite, () => setFailure(tr("staff.invalidFormHint")))(event);
                  }}
                >
                  <FormField label={tr("staff.displayNameLabel")} htmlFor="staff-name" error={errors.displayName?.message}>
                    <input
                      id="staff-name"
                      {...register("displayName")}
                      aria-invalid={Boolean(errors.displayName)}
                      className={cn(inputClass, errors.displayName && "border-destructive")}
                    />
                  </FormField>
                  <FormField label={tr("staff.roleKeyLabel")} htmlFor="staff-role" error={errors.roleKey?.message}>
                    <select
                      id="staff-role"
                      {...register("roleKey")}
                      aria-invalid={Boolean(errors.roleKey)}
                      className={cn(inputClass, errors.roleKey && "border-destructive")}
                    >
                      {SHOP_ROLE_KEYS.map((role) => (
                        <option key={role} value={role}>
                          {tr(`staff.roleLabels.${role}`)}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <button type="submit" className={buttonVariants()}>
                    {tr("staff.invite")}
                  </button>
                </form>
              </CardContent>
            </CardShell>
          ) : null}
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
