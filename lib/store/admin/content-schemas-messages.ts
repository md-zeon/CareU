/** Message keys used as zod validation errors. */

export type ContentValidationMessages = {
  titleRequired: string;
  blocksRequired: string;
  bodyRequired: string;
  reasonRequired: string;
  reasonTooLong: string;
  versionRequired: string;
  subjectRequired: string;
  templateBodyRequired: string;
  variablesRequired: string;
  presetRequired: string;
  rawCssTooLong: string;
};
