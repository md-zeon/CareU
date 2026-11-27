/** Scenario parsing for the support journey. Unknown values fall back to default. */

import type { SupportScenario, SupportScenarioId } from "./types";

export const SUPPORT_SCENARIO_IDS: SupportScenarioId[] = [
  "default",
  "help_empty_search",
  "article_not_found",
  "policy_not_found",
  "invalid_form",
  "submit_failed",
  "empty_cases",
  "case_not_found",
  "loading",
  "error",
  "unknown_order_context",
  "unknown_scenario",
];

const variants: Record<SupportScenarioId, SupportScenario> = {
  default: {
    id: "default",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "default",
  },
  help_empty_search: {
    id: "help_empty_search",
    helpVariant: "empty",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "default",
  },
  article_not_found: {
    id: "article_not_found",
    helpVariant: "default",
    articleVariant: "not_found",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "default",
  },
  policy_not_found: {
    id: "policy_not_found",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "not_found",
    intakeVariant: "default",
    caseVariant: "default",
  },
  invalid_form: {
    id: "invalid_form",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "invalid",
    caseVariant: "default",
  },
  submit_failed: {
    id: "submit_failed",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "submit_failed",
    caseVariant: "default",
  },
  empty_cases: {
    id: "empty_cases",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "empty",
  },
  case_not_found: {
    id: "case_not_found",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "not_found",
  },
  loading: {
    id: "loading",
    helpVariant: "loading",
    articleVariant: "loading",
    policyVariant: "loading",
    intakeVariant: "loading",
    caseVariant: "loading",
  },
  error: {
    id: "error",
    helpVariant: "error",
    articleVariant: "error",
    policyVariant: "error",
    intakeVariant: "error",
    caseVariant: "error",
  },
  unknown_order_context: {
    id: "unknown_order_context",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "unknown_context",
    caseVariant: "default",
  },
  /** Explicit switcher entry that demonstrates the fallback behaviour. */
  unknown_scenario: {
    id: "default",
    helpVariant: "default",
    articleVariant: "default",
    policyVariant: "default",
    intakeVariant: "default",
    caseVariant: "default",
  },
};

export function isSupportScenarioId(value: string): value is SupportScenarioId {
  return (SUPPORT_SCENARIO_IDS as string[]).includes(value);
}

export function getSupportScenario(raw?: string | string[] | null): SupportScenario {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !isSupportScenarioId(value)) return variants.default;
  return variants[value];
}
