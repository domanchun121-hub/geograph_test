import type { GeoFeature, GeoFeatureCategory, GeoLayer } from "../geo";
import type { MapRegionVector, TrainingMode } from "../types/training";
import type { PracticeTask } from "./practiceTasks";
import type { Question } from "./types";
import type { TrainingHint } from "./hints";

export type GeoContentPackage = {
  defaultTarget: {
    category: GeoFeatureCategory;
    layerId: string;
  };
  id: string;
  layers: GeoLayer[];
  mode: TrainingMode;
  questionFactory: GeoQuestionFactory;
  resolveMapRegion?: (featureId: string) => MapRegionVector | null;
  title: string;
};

export type GeoQuestionFactoryInput = {
  contentPackage: GeoContentPackage;
  task: PracticeTask;
};

export type GeoQuestionFactory = {
  createQuestion: (input: GeoQuestionFactoryInput) => Question | null;
  getHints?: (input: GeoQuestionFactoryInput) => TrainingHint[];
  getTaskTypeLabel?: (task: PracticeTask) => string;
  getTargetTitle?: (input: GeoQuestionFactoryInput & { isFinished: boolean }) => string;
};

export function findGeoFeature(contentPackage: GeoContentPackage, featureId: string): GeoFeature | null {
  for (const layer of contentPackage.layers) {
    const feature = layer.features.find((item) => item.id === featureId);

    if (feature) {
      return feature;
    }
  }

  return null;
}

export function getMapRegionForFeature(
  contentPackage: GeoContentPackage,
  featureId: string,
): MapRegionVector | null {
  return (
    contentPackage.resolveMapRegion?.(featureId) ??
    contentPackage.mode.regions.find((region) => region.id === featureId) ??
    null
  );
}

export function createQuestionForTask(contentPackage: GeoContentPackage, task: PracticeTask) {
  return contentPackage.questionFactory.createQuestion({
    contentPackage,
    task,
  });
}

export function getHintsForTask(contentPackage: GeoContentPackage, task: PracticeTask) {
  return (
    contentPackage.questionFactory.getHints?.({
      contentPackage,
      task,
    }) ?? []
  );
}

export function getTaskTypeLabel(contentPackage: GeoContentPackage, task: PracticeTask | null) {
  if (!task) {
    return "完成";
  }

  return contentPackage.questionFactory.getTaskTypeLabel?.(task) ?? task.type;
}
