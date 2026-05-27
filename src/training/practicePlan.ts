import {
  createPracticeTask,
  type PracticeTask,
  type PracticeTaskTargetDefaults,
  type PracticeTaskType,
} from "./practiceTasks";
import { prioritizeItemsForReview, type MasterySchedulerStore } from "./masteryScheduler";

export type PracticePlanStep = {
  count: number;
  type: PracticeTaskType;
};

export type CreateMixedPracticeTasksInput<TItem extends { id: string }> = PracticeTaskTargetDefaults & {
  items: TItem[];
  plan: PracticePlanStep[];
  seed: string;
  store: MasterySchedulerStore;
};

const MATCH_KIND_ROTATION = ["capital", "abbreviation", "region"] as const;

export const DAILY_MIXED_PLAN: PracticePlanStep[] = [
  { type: "locate", count: 4 },
  { type: "name", count: 2 },
  { type: "match", count: 2 },
];

export function createMixedPracticeTasks<TItem extends { id: string }>({
  items,
  plan,
  seed,
  store,
  targetCategory,
  targetLayerId,
}: CreateMixedPracticeTasksInput<TItem>): PracticeTask[] {
  const selectedTargetIds = new Set<string>();
  const tasks: PracticeTask[] = [];

  for (const step of plan) {
    const unusedItems = items.filter((item) => !selectedTargetIds.has(item.id));
    const scopedItems = unusedItems.length >= step.count ? unusedItems : items;
    const orderedItems = prioritizeItemsForReview(scopedItems, store, step.type, {
      randomSeed: `${seed}:${step.type}`,
      randomizeWithinPriority: true,
    }).slice(0, Math.min(step.count, scopedItems.length));

    orderedItems.forEach((item, index) => {
      selectedTargetIds.add(item.id);
      tasks.push(
        createPracticeTask({
          matchKind:
            step.type === "match"
              ? MATCH_KIND_ROTATION[(tasks.length + index) % MATCH_KIND_ROTATION.length]
              : undefined,
          seed: `${seed}:${step.type}:${index}`,
          targetCategory,
          targetId: item.id,
          targetLayerId,
          type: step.type,
        }),
      );
    });
  }

  return tasks;
}
