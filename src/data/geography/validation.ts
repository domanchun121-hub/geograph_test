import type { ChinaGeographicRegion, GeographyKnowledgeSet } from "./types";

export type GeographyValidationSeverity = "error" | "warning";

export type GeographyValidationIssue = {
  code: string;
  message: string;
  severity: GeographyValidationSeverity;
  field?: string;
  regionId?: string;
  referenceId?: string;
};

export type GeographyValidationResult = {
  checkedRegionCount: number;
  errorCount: number;
  warningCount: number;
  issues: GeographyValidationIssue[];
  ok: boolean;
};

export type ValidateChinaProvincialKnowledgeOptions = {
  expectedRegionCount?: number;
};

const DEFAULT_CHINA_PROVINCIAL_REGION_COUNT = 34;

const VALID_CHINA_REGIONS = new Set<ChinaGeographicRegion>([
  "north",
  "northeast",
  "east",
  "central",
  "south",
  "southwest",
  "northwest",
]);

export function validateChinaProvincialKnowledgeSet(
  knowledgeSet: GeographyKnowledgeSet,
  options: ValidateChinaProvincialKnowledgeOptions = {},
): GeographyValidationResult {
  const expectedRegionCount = options.expectedRegionCount ?? DEFAULT_CHINA_PROVINCIAL_REGION_COUNT;
  const issues: GeographyValidationIssue[] = [];
  const regionIds = knowledgeSet.regions.map((region) => region.id);
  const validRegionIds = new Set(regionIds.filter((regionId) => hasText(regionId)));

  if (knowledgeSet.regions.length !== expectedRegionCount) {
    issues.push({
      code: "invalid-region-count",
      message: `Expected ${expectedRegionCount} China provincial-level regions, found ${knowledgeSet.regions.length}.`,
      severity: "error",
    });
  }

  for (const duplicateId of getDuplicateIds(regionIds)) {
    issues.push({
      code: "duplicate-region-id",
      message: `Region id "${duplicateId}" is duplicated.`,
      severity: "error",
      field: "id",
      regionId: duplicateId,
    });
  }

  for (const region of knowledgeSet.regions) {
    validateRequiredRegionFields(region, issues);
    validateCommonConfusions(region.id, region.commonConfusions, validRegionIds, issues);
  }

  const errorCount = issues.filter((issue) => issue.severity === "error").length;
  const warningCount = issues.length - errorCount;

  return {
    checkedRegionCount: knowledgeSet.regions.length,
    errorCount,
    warningCount,
    issues,
    ok: errorCount === 0,
  };
}

function validateRequiredRegionFields(
  region: GeographyKnowledgeSet["regions"][number],
  issues: GeographyValidationIssue[],
) {
  if (!hasText(region.id)) {
    issues.push(createMissingFieldIssue(region.id, "id"));
  }

  if (!hasText(region.capital)) {
    issues.push(createMissingFieldIssue(region.id, "capital"));
  }

  if (!Array.isArray(region.abbreviation) || !region.abbreviation.some((value) => hasText(value))) {
    issues.push(createMissingFieldIssue(region.id, "abbreviation"));
  }

  if (!VALID_CHINA_REGIONS.has(region.region)) {
    issues.push({
      code: "invalid-region",
      message: `${getRegionLabel(region.id)} has invalid region "${String(region.region)}".`,
      severity: "error",
      field: "region",
      regionId: region.id,
    });
  }

  if (!Number.isInteger(region.difficulty) || region.difficulty < 1 || region.difficulty > 5) {
    issues.push({
      code: "invalid-difficulty",
      message: `${getRegionLabel(region.id)} has invalid difficulty "${String(region.difficulty)}"; expected 1-5.`,
      severity: "error",
      field: "difficulty",
      regionId: region.id,
    });
  }
}

function validateCommonConfusions(
  regionId: string,
  commonConfusions: GeographyKnowledgeSet["regions"][number]["commonConfusions"],
  validRegionIds: Set<string>,
  issues: GeographyValidationIssue[],
) {
  if (!Array.isArray(commonConfusions)) {
    return;
  }

  commonConfusions.forEach((confusion, index) => {
    if (!hasText(confusion.withId)) {
      issues.push({
        code: "missing-common-confusion-id",
        message: `${getRegionLabel(regionId)} commonConfusions[${index}] is missing withId.`,
        severity: "error",
        field: "commonConfusions.withId",
        regionId,
      });
      return;
    }

    if (confusion.withId === regionId) {
      issues.push({
        code: "self-common-confusion",
        message: `${getRegionLabel(regionId)} commonConfusions[${index}] points to itself.`,
        severity: "error",
        field: "commonConfusions.withId",
        referenceId: confusion.withId,
        regionId,
      });
      return;
    }

    if (!validRegionIds.has(confusion.withId)) {
      issues.push({
        code: "invalid-common-confusion-id",
        message: `${getRegionLabel(regionId)} commonConfusions[${index}] points to unknown id "${confusion.withId}".`,
        severity: "error",
        field: "commonConfusions.withId",
        referenceId: confusion.withId,
        regionId,
      });
    }
  });
}

function createMissingFieldIssue(regionId: string, field: string): GeographyValidationIssue {
  return {
    code: "missing-required-field",
    message: `${getRegionLabel(regionId)} is missing required field "${field}".`,
    severity: "error",
    field,
    regionId,
  };
}

function getDuplicateIds(regionIds: string[]) {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const regionId of regionIds) {
    if (!hasText(regionId)) {
      continue;
    }

    if (seen.has(regionId)) {
      duplicates.add(regionId);
      continue;
    }

    seen.add(regionId);
  }

  return [...duplicates];
}

function getRegionLabel(regionId: string) {
  return hasText(regionId) ? `Region "${regionId}"` : "A region";
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
