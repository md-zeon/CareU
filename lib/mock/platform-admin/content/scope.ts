/** Prototype role rehearsal for the content journey. Never real authorization. */

import { CONTENT_ACTION_REASON_CODES } from "./fixtures.ts";
import {
  CONTENT_PERSONA_IDS,
  type ContentActionId,
  type ContentAreaId,
  type ContentPersonaId,
  type ContentPersonaRole,
  type ContentPersonaScope,
  type ContentReasonCode,
} from "./types.ts";

export { CONTENT_PERSONA_IDS };

const allAreas: ContentAreaId[] = ["hub", "site", "theme", "notifications", "analytics", "navigation"];
const allActions: ContentActionId[] = [
  "save_content_draft",
  "preview_content_draft",
  "publish_content_draft",
  "apply_theme",
  "restore_theme",
  "restore_theme_default",
  "save_template",
  "activate_template",
  "send_test_notice",
  "retry_delivery",
];

const contentActions: ContentActionId[] = ["save_content_draft", "preview_content_draft", "publish_content_draft"];
const draftActions: ContentActionId[] = ["save_content_draft", "preview_content_draft"];
const templateActions: ContentActionId[] = ["save_template", "activate_template"];
const sendActions: ContentActionId[] = ["send_test_notice", "retry_delivery"];

const personaRoles: Record<string, ContentPersonaRole> = {
  "persona-platform-super-admin": "super_admin",
  "persona-platform-admin": "platform_admin",
  "persona-platform-catalog": "catalogue_pricing",
  "persona-platform-support": "customer_support",
  "persona-platform-finance": "finance_settlements",
};

export function roleKeyForContentPersona(personaId: string | null | undefined): ContentPersonaRole | null {
  if (!personaId) return null;
  return personaRoles[personaId] ?? null;
}

export const CONTENT_PERSONA_SCOPES: Record<ContentPersonaRole, ContentPersonaScope> = {
  super_admin: {
    roleKey: "super_admin",
    label: { en: "Platform super admin", bn: "প্ল্যাটফর্ম সুপার অ্যাডমিন" },
    visibleAreaIds: allAreas,
    allowedActions: allActions,
    readOnly: false,
    canViewCareUAnalytics: true,
  },
  platform_admin: {
    roleKey: "platform_admin",
    label: { en: "Platform admin", bn: "প্ল্যাটফর্ম অ্যাডমিন" },
    visibleAreaIds: allAreas,
    allowedActions: [...contentActions, ...templateActions, ...sendActions],
    readOnly: false,
    canViewCareUAnalytics: true,
  },
  catalogue_pricing: {
    roleKey: "catalogue_pricing",
    label: { en: "Catalogue and pricing", bn: "ক্যাটালগ ও মূল্য" },
    visibleAreaIds: ["hub", "site", "analytics"],
    allowedActions: draftActions,
    readOnly: false,
    canViewCareUAnalytics: false,
  },
  customer_support: {
    roleKey: "customer_support",
    label: { en: "Customer support", bn: "কাস্টমার সাপোর্ট" },
    visibleAreaIds: ["hub", "notifications", "analytics"],
    allowedActions: templateActions,
    readOnly: false,
    canViewCareUAnalytics: false,
  },
  finance_settlements: {
    roleKey: "finance_settlements",
    label: { en: "Finance and settlements", bn: "ফাইন্যান্স ও সেটেলমেন্ট" },
    visibleAreaIds: ["hub", "analytics"],
    allowedActions: [],
    readOnly: true,
    canViewCareUAnalytics: true,
  },
  restricted: {
    roleKey: "restricted",
    label: { en: "Restricted", bn: "সীমাবদ্ধ" },
    visibleAreaIds: [],
    allowedActions: [],
    readOnly: true,
    canViewCareUAnalytics: false,
  },
};

export function getContentPersonaScope(roleKey: string | null | undefined): ContentPersonaScope | null {
  if (!roleKey || !(roleKey in CONTENT_PERSONA_SCOPES)) return null;
  return CONTENT_PERSONA_SCOPES[roleKey as ContentPersonaRole];
}

export function scopeForContentPersona(personaId: string | null | undefined): ContentPersonaScope | null {
  return getContentPersonaScope(roleKeyForContentPersona(personaId));
}

export function canAccessContentArea(personaId: string | null | undefined, area: ContentAreaId): boolean {
  return scopeForContentPersona(personaId)?.visibleAreaIds.includes(area) ?? false;
}

export function canPerformContentAction(personaId: string | null | undefined, action: ContentActionId): boolean {
  return scopeForContentPersona(personaId)?.allowedActions.includes(action) ?? false;
}

export function canViewCareUAnalytics(personaId: string | null | undefined): boolean {
  return scopeForContentPersona(personaId)?.canViewCareUAnalytics ?? false;
}

export function isContentReadOnly(personaId: string | null | undefined): boolean {
  return scopeForContentPersona(personaId)?.readOnly ?? true;
}

export function contentAreaForAction(action: ContentActionId): ContentAreaId {
  if (action === "apply_theme" || action === "restore_theme" || action === "restore_theme_default") return "theme";
  if (action === "save_template" || action === "activate_template" || action === "send_test_notice" || action === "retry_delivery") {
    return "notifications";
  }
  return "site";
}

export function contentActionAllowed(personaId: string | null | undefined, action: ContentActionId): boolean {
  return canAccessContentArea(personaId, contentAreaForAction(action)) && canPerformContentAction(personaId, action);
}

export function reasonCodesForContentAction(action: ContentActionId): readonly ContentReasonCode[] {
  return CONTENT_ACTION_REASON_CODES[action] ?? [];
}

export function isContentReasonAllowedForAction(
  action: ContentActionId,
  reasonCode: ContentReasonCode,
): boolean {
  return reasonCodesForContentAction(action).includes(reasonCode);
}

export function isKnownContentPersona(personaId: string | null | undefined): personaId is ContentPersonaId {
  return Boolean(personaId && (CONTENT_PERSONA_IDS as readonly string[]).includes(personaId));
}
