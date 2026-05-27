import { prioritizeItemsForReview, type MasterySchedulerStore } from "./masteryScheduler";
import type { MapRegionVector } from "../types/training";

export type ShapePuzzleQuestion = {
  id: string;
  options: string[];
  target: MapRegionVector;
};

export function createShapePuzzleQuestions({
  regions,
  questionCount,
  seed = Date.now(),
  store,
}: {
  questionCount: number;
  regions: MapRegionVector[];
  seed?: number | string;
  store: MasterySchedulerStore;
}): ShapePuzzleQuestion[] {
  const queue = prioritizeItemsForReview(regions, store, "name", {
    randomSeed: `shape-puzzle:${seed}`,
  }).slice(0, Math.min(questionCount, regions.length));

  return queue.map((target) => ({
    id: `shape-puzzle-${target.id}`,
    options: createPuzzleOptions(target, regions),
    target,
  }));
}

function createPuzzleOptions(target: MapRegionVector, regions: MapRegionVector[]) {
  const options = [target.name, ...regions.filter((region) => region.id !== target.id).map((region) => region.name)];
  return rotateOptions([...new Set(options)].slice(0, 4), target.id);
}

function rotateOptions(options: string[], seed: string) {
  if (options.length <= 1) {
    return options;
  }

  const offset = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
  return [...options.slice(offset), ...options.slice(0, offset)];
}
