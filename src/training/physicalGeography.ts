import {
  CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  type ChinaPhysicalFeatureKind,
  type PhysicalGeographyFeatureKnowledge,
  type PhysicalGeographyKnowledgeSet,
} from "../data/geography";
import type { LocateQuestion, NameQuestion, QuestionType } from "./types";

const DEFAULT_OPTION_COUNT = 4;

export type PhysicalGeographyQuestionType = Extract<QuestionType, "locate" | "name">;

export type PhysicalFeatureFilter = {
  featureIds?: string[];
  kinds?: ChinaPhysicalFeatureKind[];
  knowledgeSet?: PhysicalGeographyKnowledgeSet;
};

export type GeneratePhysicalLocateQuestionInput = {
  feature: PhysicalGeographyFeatureKnowledge;
};

export type GeneratePhysicalNameQuestionInput = {
  feature: PhysicalGeographyFeatureKnowledge;
  knowledgeSet?: PhysicalGeographyKnowledgeSet;
  optionCount?: number;
};

export type GeneratePhysicalNameOptionsInput = {
  targetFeatureId: string;
  knowledgeSet?: PhysicalGeographyKnowledgeSet;
  optionCount?: number;
};

export type GeneratePhysicalQuestionBankInput = PhysicalFeatureFilter & {
  optionCount?: number;
  questionTypes?: PhysicalGeographyQuestionType[];
};

export function getPhysicalGeographyFeatures({
  featureIds,
  kinds,
  knowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
}: PhysicalFeatureFilter = {}) {
  const featureIdSet = featureIds ? new Set(featureIds) : undefined;
  const kindSet = kinds ? new Set(kinds) : undefined;

  return knowledgeSet.features.filter((feature) => {
    const matchesFeature = !featureIdSet || featureIdSet.has(feature.id);
    const matchesKind = !kindSet || kindSet.has(feature.kind);

    return matchesFeature && matchesKind;
  });
}

export function generatePhysicalLocateQuestion({
  feature,
}: GeneratePhysicalLocateQuestionInput): LocateQuestion {
  return {
    id: `physical-locate-${feature.id}`,
    type: "locate",
    prompt: `在地图上定位：${feature.name}`,
    regionIds: [feature.id],
    targetRegionId: feature.id,
    targetName: feature.name,
    difficulty: feature.difficulty,
    examKeywords: feature.examKeywords,
  };
}

export function generatePhysicalNameQuestion({
  feature,
  knowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  optionCount = DEFAULT_OPTION_COUNT,
}: GeneratePhysicalNameQuestionInput): NameQuestion {
  return {
    id: `physical-name-${feature.id}`,
    type: "name",
    prompt: "选择地图高亮的物理地理要素名称",
    regionIds: [feature.id],
    targetRegionId: feature.id,
    acceptedAnswers: [feature.name, ...feature.aliases],
    options: generatePhysicalNameOptions({
      targetFeatureId: feature.id,
      knowledgeSet,
      optionCount,
    }),
    difficulty: feature.difficulty,
    examKeywords: feature.examKeywords,
  };
}

export function generatePhysicalNameOptions({
  targetFeatureId,
  knowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  optionCount = DEFAULT_OPTION_COUNT,
}: GeneratePhysicalNameOptionsInput) {
  const targetFeature = knowledgeSet.features.find((feature) => feature.id === targetFeatureId);

  if (!targetFeature) {
    return [];
  }

  const candidates = [
    ...getCommonConfusionIds(targetFeature, knowledgeSet),
    ...getSameCategoryFeatureIds(targetFeature, knowledgeSet),
    ...getSameRegionFeatureIds(targetFeature, knowledgeSet),
    ...getSameKindFeatureIds(targetFeature, knowledgeSet),
    ...knowledgeSet.features.map((feature) => feature.id),
  ];
  const optionIds = takeUniqueIds([targetFeatureId, ...candidates], optionCount);
  const options = optionIds
    .map((featureId) => knowledgeSet.features.find((feature) => feature.id === featureId)?.name)
    .filter((name): name is string => Boolean(name));

  return rotateOptions(options, targetFeatureId);
}

export function generatePhysicalQuestionBank({
  featureIds,
  kinds,
  knowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  optionCount = DEFAULT_OPTION_COUNT,
  questionTypes = ["locate", "name"],
}: GeneratePhysicalQuestionBankInput = {}) {
  const features = getPhysicalGeographyFeatures({ featureIds, kinds, knowledgeSet });

  return features.flatMap((feature) =>
    questionTypes.map((questionType) =>
      questionType === "locate"
        ? generatePhysicalLocateQuestion({ feature })
        : generatePhysicalNameQuestion({ feature, knowledgeSet, optionCount }),
    ),
  );
}

function getCommonConfusionIds(
  targetFeature: PhysicalGeographyFeatureKnowledge,
  knowledgeSet: PhysicalGeographyKnowledgeSet,
) {
  const validIds = new Set(knowledgeSet.features.map((feature) => feature.id));

  return targetFeature.commonConfusions
    .map((confusion) => confusion.withId)
    .filter((featureId): featureId is string => typeof featureId === "string" && validIds.has(featureId));
}

function getSameCategoryFeatureIds(
  targetFeature: PhysicalGeographyFeatureKnowledge,
  knowledgeSet: PhysicalGeographyKnowledgeSet,
) {
  return knowledgeSet.features
    .filter(
      (feature) =>
        feature.id !== targetFeature.id &&
        feature.kind === targetFeature.kind &&
        feature.category === targetFeature.category,
    )
    .map((feature) => feature.id);
}

function getSameRegionFeatureIds(
  targetFeature: PhysicalGeographyFeatureKnowledge,
  knowledgeSet: PhysicalGeographyKnowledgeSet,
) {
  const targetRegions = new Set(targetFeature.regions);

  return knowledgeSet.features
    .filter(
      (feature) =>
        feature.id !== targetFeature.id &&
        feature.kind === targetFeature.kind &&
        feature.regions.some((region) => targetRegions.has(region)),
    )
    .map((feature) => feature.id);
}

function getSameKindFeatureIds(
  targetFeature: PhysicalGeographyFeatureKnowledge,
  knowledgeSet: PhysicalGeographyKnowledgeSet,
) {
  return knowledgeSet.features
    .filter((feature) => feature.id !== targetFeature.id && feature.kind === targetFeature.kind)
    .map((feature) => feature.id);
}

function takeUniqueIds(featureIds: string[], count: number) {
  const seen = new Set<string>();
  const output: string[] = [];

  for (const featureId of featureIds) {
    if (seen.has(featureId)) {
      continue;
    }

    seen.add(featureId);
    output.push(featureId);

    if (output.length >= count) {
      return output;
    }
  }

  return output;
}

function rotateOptions(options: string[], seed: string) {
  if (options.length <= 1) {
    return options;
  }

  const offset = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;

  return [...options.slice(offset), ...options.slice(0, offset)];
}
