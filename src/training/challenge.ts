import { prioritizeItemsForReview, type MasterySchedulerStore } from "./masteryScheduler";
import { DAILY_MIXED_PLAN, createMixedPracticeTasks } from "./practicePlan";
import type { PracticeTask, PracticeTaskTargetDefaults } from "./practiceTasks";
import { getLocalDateKey } from "./progress";
import type { QuestionType } from "./types";

export type ChallengeQueueInput<TItem extends { id: string }> = {
  itemIds?: string[];
  items: TItem[];
  questionCount: number;
  questionType: QuestionType;
  seed?: number | string;
  store: MasterySchedulerStore;
};

export type ChallengeDefinition<TItem extends { id: string }> = {
  id: string;
  label: string;
  queue: TItem[];
  seed: string;
};

export function createChallengeQueue<TItem extends { id: string }>({
  itemIds,
  items,
  questionCount,
  questionType,
  seed = Date.now(),
  store,
}: ChallengeQueueInput<TItem>) {
  // Keep queue construction as a pure strategy function so future maps can reuse it.
  const itemIdSet = itemIds ? new Set(itemIds) : null;
  const scopedItems = itemIdSet ? items.filter((item) => itemIdSet.has(item.id)) : items;

  return prioritizeItemsForReview(scopedItems, store, questionType, {
    randomSeed: `${questionType}:${seed}`,
    randomizeWithinPriority: true,
  }).slice(0, Math.min(questionCount, scopedItems.length));
}

export function createDailyChallenge<TItem extends { id: string }>({
  items,
  questionCount,
  store,
  targetCategory,
  targetLayerId,
}: PracticeTaskTargetDefaults & {
  items: TItem[];
  questionCount: number;
  store: MasterySchedulerStore;
}): ChallengeDefinition<PracticeTask> {
  // Date-based seed gives a stable daily task while still changing across days.
  const date = getLocalDateKey();
  const seed = `daily:${date}`;

  return {
    id: seed,
    label: "今日 3 分钟挑战",
    queue: createMixedPracticeTasks({
      items,
      plan: limitPlanToQuestionCount(DAILY_MIXED_PLAN, questionCount),
      seed,
      store,
      targetCategory,
      targetLayerId,
    }),
    seed,
  };
}

function limitPlanToQuestionCount(plan: typeof DAILY_MIXED_PLAN, questionCount: number) {
  let remainingCount = questionCount;

  return plan
    .map((step) => {
      const count = Math.min(step.count, Math.max(0, remainingCount));
      remainingCount -= count;
      return {
        ...step,
        count,
      };
    })
    .filter((step) => step.count > 0);
}

export function createExamChallenge<TItem extends { id: string }>({
  items,
  questionCount,
  seed = `exam:${Date.now()}`,
  store,
}: {
  items: TItem[];
  questionCount: number;
  seed?: string;
  store: MasterySchedulerStore;
}): ChallengeDefinition<TItem> {
  return {
    id: seed,
    label: "20 题考试模拟",
    queue: createChallengeQueue({
      items,
      questionCount,
      questionType: "locate",
      seed,
      store,
    }),
    seed,
  };
}
