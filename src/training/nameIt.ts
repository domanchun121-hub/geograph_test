import type { GeographyKnowledgeSet, GeographyRegionKnowledge } from "../data/geography";
import type { MapRegionVector } from "../types/training";
import type { NameQuestion } from "./types";

const DEFAULT_OPTION_COUNT = 4;

export type GenerateNameQuestionInput = {
  region: MapRegionVector;
  allRegions: MapRegionVector[];
  knowledgeSet: GeographyKnowledgeSet;
  optionCount?: number;
};

export function generateNameQuestion({
  allRegions,
  knowledgeSet,
  optionCount = DEFAULT_OPTION_COUNT,
  region,
}: GenerateNameQuestionInput): NameQuestion {
  const options = generateNameOptions(region.id, allRegions, knowledgeSet, optionCount);

  return {
    id: `name-${region.id}`,
    type: "name",
    prompt: "选择地图高亮区域的名称",
    regionIds: [region.id],
    targetRegionId: region.id,
    acceptedAnswers: [region.name],
    options,
  };
}

export function generateNameOptions(
  targetRegionId: string,
  allRegions: MapRegionVector[],
  knowledgeSet: GeographyKnowledgeSet,
  optionCount = DEFAULT_OPTION_COUNT,
) {
  const targetRegion = allRegions.find((region) => region.id === targetRegionId);

  if (!targetRegion) {
    return [];
  }

  const targetKnowledge = knowledgeSet.regions.find((region) => region.id === targetRegionId);
  const candidates = [
    ...getCommonConfusionIds(targetKnowledge),
    ...getNeighborIds(targetKnowledge),
    ...getSameMacroRegionIds(targetKnowledge, knowledgeSet),
    ...allRegions.map((region) => region.id),
  ];
  const optionIds = takeUniqueIds([targetRegionId, ...candidates], optionCount);
  const options = optionIds
    .map((regionId) => allRegions.find((region) => region.id === regionId)?.name)
    .filter((name): name is string => Boolean(name));

  return rotateOptions(options, targetRegionId);
}

function getCommonConfusionIds(region: GeographyRegionKnowledge | undefined) {
  return (
    region?.commonConfusions
      .map((confusion) => confusion.withId)
      .filter((regionId): regionId is string => Boolean(regionId)) ?? []
  );
}

function getNeighborIds(region: GeographyRegionKnowledge | undefined) {
  return (
    region?.neighbors
      .map((neighbor) => neighbor.id)
      .filter((regionId): regionId is string => Boolean(regionId)) ?? []
  );
}

function getSameMacroRegionIds(
  targetRegion: GeographyRegionKnowledge | undefined,
  knowledgeSet: GeographyKnowledgeSet,
) {
  if (!targetRegion) {
    return [];
  }

  return knowledgeSet.regions
    .filter((region) => region.region === targetRegion.region && region.id !== targetRegion.id)
    .map((region) => region.id);
}

function takeUniqueIds(regionIds: string[], count: number) {
  const seen = new Set<string>();
  const output: string[] = [];

  for (const regionId of regionIds) {
    if (seen.has(regionId)) {
      continue;
    }

    seen.add(regionId);
    output.push(regionId);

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
