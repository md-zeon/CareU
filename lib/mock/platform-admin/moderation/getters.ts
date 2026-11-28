/** Pure getters for the browser only moderation queues and details. */

import {
  DEFAULT_SCENARIO,
  withScenario,
  type MockScenario,
  type ScenarioResult,
} from "../../../mock/types.ts";
import {
  moderationFixtureRecords,
  moderationFixtureTrustActions,
} from "./fixtures.ts";
import { getStatusesForFlow } from "./scope.ts";
import {
  MODERATION_FILTER_KEYS,
  MODERATION_FLOW_IDS,
  type ModerationFilterValue,
  type ModerationFlowId,
  type ModerationQueuePage,
  type ModerationRecord,
  type ModerationStatusFilter,
  type MockTrustAction,
} from "./types.ts";

export const MODERATION_PAGE_SIZE = 10;

const MODERATION_SCENARIOS: MockScenario[] = ["default", "empty", "loading", "error", "success"];

type QueryValue = string | number | string[] | undefined | null;

function firstValue(value: QueryValue): string | undefined {
  if (typeof value === "number") return String(value);
  return Array.isArray(value) ? value[0] : value ?? undefined;
}

export function parseModerationScenario(value: QueryValue): MockScenario {
  const raw = firstValue(value);
  return raw && (MODERATION_SCENARIOS as readonly string[]).includes(raw)
    ? (raw as MockScenario)
    : DEFAULT_SCENARIO;
}

export function parseModerationFlow(value: QueryValue): ModerationFlowId | null {
  const raw = firstValue(value);
  return raw && (MODERATION_FLOW_IDS as readonly string[]).includes(raw)
    ? (raw as ModerationFlowId)
    : null;
}

export function parseModerationPage(value: QueryValue): number {
  const parsed = Number(firstValue(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function parseModerationPageParam(value: QueryValue): number {
  return parseModerationPage(value);
}

export function parseModerationStatus(flow: ModerationFlowId, value: QueryValue): ModerationStatusFilter {
  const raw = firstValue(value);
  if (!raw) return "all";
  const statuses = getStatusesForFlow(flow) as readonly string[];
  return statuses.includes(raw) ? (raw as ModerationStatusFilter) : "all";
}

export function parseModerationFilter(value: QueryValue): ModerationFilterValue {
  const raw = firstValue(value);
  if (!raw) return "all";
  return (MODERATION_FILTER_KEYS as readonly string[]).includes(raw)
    ? (raw as ModerationFilterValue)
    : "all";
}

type QueueOptions = {
  scenario?: MockScenario;
  status?: ModerationStatusFilter;
  filter?: ModerationFilterValue;
  page?: QueryValue;
};

/** Counts and page totals are derived at read time, never stored. */
export function buildModerationQueuePage(
  flow: ModerationFlowId,
  records: ModerationRecord[],
  options: QueueOptions = {},
): ModerationQueuePage {
  const statuses = getStatusesForFlow(flow);
  const status = options.status && (statuses as readonly string[]).includes(options.status)
    ? options.status
    : "all";
  const filter = options.filter && (MODERATION_FILTER_KEYS as readonly string[]).includes(options.filter)
    ? options.filter
    : "all";

  const filtered = records.filter((record) => {
    const matchesStatus = status === "all" || record.status === status;
    const matchesFilter = filter === "all" || record.filterKey === filter;
    return matchesStatus && matchesFilter;
  });

  const totalRows = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / MODERATION_PAGE_SIZE));
  const requestedPage = parseModerationPage(options.page);
  const page = Math.min(requestedPage, totalPages);
  const rows = filtered.slice((page - 1) * MODERATION_PAGE_SIZE, page * MODERATION_PAGE_SIZE);

  const tabs = [
    { status: "all" as const, count: records.length },
    ...statuses.map((item) => ({
      status: item,
      count: records.filter((record) => record.status === item).length,
    })),
  ];

  return {
    flow,
    rows,
    tabs,
    filterOptions: [...MODERATION_FILTER_KEYS],
    status,
    filter,
    page,
    pageSize: MODERATION_PAGE_SIZE,
    totalPages,
    totalRows,
  };
}

function emptyQueuePage(flow: ModerationFlowId, page: ModerationQueuePage): ModerationQueuePage {
  return {
    ...page,
    rows: [],
    totalRows: 0,
    totalPages: 1,
    page: 1,
  };
}

export function getModerationQueuePage(
  flow: ModerationFlowId,
  options: QueueOptions = {},
): ScenarioResult<ModerationQueuePage> {
  const fixtures = moderationFixtureRecords();
  const page = buildModerationQueuePage(flow, fixtures[flow], options);
  return withScenario(page, {
    scenario: options.scenario,
    emptyData: emptyQueuePage(flow, page),
    errorMessage: {
      en: "This moderation queue could not be loaded in the prototype.",
      bn: "এই মডারেশন সারি প্রোটোটাইপে লোড করা যায়নি।",
    },
  });
}

export function getModerationFixtureRecord(
  flow: ModerationFlowId,
  id: string,
): ModerationRecord | null {
  return moderationFixtureRecords()[flow].find((record) => record.id === id || record.subjectId === id) ?? null;
}

export function getModerationRecord(
  flow: ModerationFlowId,
  id: string,
  records?: Record<ModerationFlowId, ModerationRecord[]>,
): ModerationRecord | null {
  const source = records ? records[flow] : moderationFixtureRecords()[flow];
  return source.find((record) => record.id === id || record.subjectId === id) ?? null;
}

export function getTrustActionsForSubject(
  subjectId: string,
  actions: MockTrustAction[] = moderationFixtureTrustActions(),
): MockTrustAction[] {
  return actions.filter((action) => action.subjectId === subjectId);
}
