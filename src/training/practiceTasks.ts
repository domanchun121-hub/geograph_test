import type { GeoFeatureCategory } from "../geo";
import type { MatchItKind } from "./matchIt";

export type PracticeTaskType = "locate" | "name" | "match";

export type PracticeTask = {
  id: string;
  matchKind?: MatchItKind;
  originTaskId?: string;
  retryCount?: number;
  targetCategory: GeoFeatureCategory;
  targetId: string;
  targetLayerId: string;
  type: PracticeTaskType;
};

export type PracticeTaskTargetDefaults = {
  targetCategory: GeoFeatureCategory;
  targetLayerId: string;
};

export type CreatePracticeTaskInput = PracticeTaskTargetDefaults & {
  matchKind?: MatchItKind;
  seed: string;
  targetId: string;
  type: PracticeTaskType;
};

const LEGACY_PROVINCE_TARGET: PracticeTaskTargetDefaults = {
  targetCategory: "province",
  targetLayerId: "china-provinces",
};

export function createPracticeTask({
  matchKind,
  seed,
  targetCategory,
  targetId,
  targetLayerId,
  type,
}: CreatePracticeTaskInput): PracticeTask {
  return {
    id: `${type}:${targetLayerId}:${targetId}:${seed}`,
    matchKind,
    targetCategory,
    targetId,
    targetLayerId,
    type,
  };
}

export function createLocatePracticeTasks(
  regions: Array<{ id: string }>,
  seed: string,
  targetDefaults: PracticeTaskTargetDefaults = LEGACY_PROVINCE_TARGET,
) {
  return regions.map((region, index) =>
    createPracticeTask({
      ...targetDefaults,
      seed: `${seed}:${index}`,
      targetId: region.id,
      type: "locate",
    }),
  );
}
