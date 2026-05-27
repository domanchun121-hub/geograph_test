import type { MasterySchedulerRecord, MasterySchedulerStore } from "./masteryScheduler";
import type { QuestionType } from "./types";

export type MapLearningStatus = "new" | "normal" | "mastered" | "weak" | "critical";

export type WeaknessSummary = {
  criticalCount: number;
  masteredCount: number;
  newCount: number;
  weakCount: number;
};

export function getLearningStatus(record: MasterySchedulerRecord | undefined): MapLearningStatus {
  // Status is intentionally coarse; UI can color maps without knowing mastery details.
  if (!record || record.attempts === 0) {
    return "new";
  }

  if (record.wrongCount >= 3 || record.accuracy < 0.45) {
    return "critical";
  }

  if (record.weakQuestionTypes.length > 0 || record.accuracy < 0.75) {
    return "weak";
  }

  if (record.strength >= 4 && record.accuracy >= 0.9) {
    return "mastered";
  }

  return "normal";
}

export function buildLearningStatusById(
  store: MasterySchedulerStore,
  itemIds: string[],
): Record<string, MapLearningStatus> {
  return Object.fromEntries(itemIds.map((itemId) => [itemId, getLearningStatus(store.items[itemId])]));
}

export function summarizeLearningStatus(statusById: Record<string, MapLearningStatus>): WeaknessSummary {
  return Object.values(statusById).reduce(
    (summary, status) => ({
      criticalCount: summary.criticalCount + (status === "critical" ? 1 : 0),
      masteredCount: summary.masteredCount + (status === "mastered" ? 1 : 0),
      newCount: summary.newCount + (status === "new" ? 1 : 0),
      weakCount: summary.weakCount + (status === "weak" ? 1 : 0),
    }),
    {
      criticalCount: 0,
      masteredCount: 0,
      newCount: 0,
      weakCount: 0,
    },
  );
}

export function getRepairTargetIds(
  store: MasterySchedulerStore,
  itemIds: string[],
  questionType?: QuestionType,
) {
  return itemIds.filter((itemId) => {
    const record = store.items[itemId];
    const status = getLearningStatus(record);

    if (status !== "weak" && status !== "critical") {
      return false;
    }

    return questionType ? Boolean(record?.weakQuestionTypes.includes(questionType)) : true;
  });
}
