/** State and actions for the browser only support prototype store. */

import type {
  SupportCaseView,
  SupportDraft,
  SupportResult,
  SupportVariant,
} from "@/lib/mock/support";

export type SupportStoredState = {
  customerPersonaId: string | null;
  draft: SupportDraft | null;
  cases: SupportCaseView[];
  nextCaseNumber: number;
};

export type SupportActions = {
  saveDraft: (customerPersonaId: string, draft: SupportDraft) => SupportResult<SupportDraft>;
  clearDraft: (customerPersonaId: string) => void;
  submitCase: (
    customerPersonaId: string,
    draft: SupportDraft,
    variant?: SupportVariant,
  ) => SupportResult<SupportCaseView>;
  resetForPersona: (customerPersonaId: string | null) => void;
};

export type SupportStore = SupportStoredState & SupportActions;
