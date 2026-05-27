import {
  CHINA_GEOGRAPHIC_REGION_LABELS,
  CHINA_GEOGRAPHIC_REGION_ORDER,
} from "../data/geography";
import type {
  ChinaGeographicRegion,
  GeographyKnowledgeSet,
  GeographyRegionKnowledge,
} from "../data/geography";
import type { MapRegionVector } from "../types/training";
import type { MatchOption, MatchPair, MatchQuestion } from "./types";

export type MatchItKind = "capital" | "abbreviation" | "region";

export type MatchItModeDefinition = {
  id: MatchItKind;
  label: string;
  targetLabel: string;
  prompt: string;
  emptyOptionLabel: string;
};

export type MatchItMetadataValidation = {
  ok: boolean;
  expectedRegionCount: number;
  actualRegionCount: number;
  issues: string[];
};

export type GenerateMatchQuestionInput = {
  kind: MatchItKind;
  knowledgeSet: GeographyKnowledgeSet;
  questionIndex: number;
  regions: MapRegionVector[];
};

export type GenerateSingleMatchQuestionInput = {
  allRegions: MapRegionVector[];
  kind: MatchItKind;
  knowledgeSet: GeographyKnowledgeSet;
  optionCount?: number;
  questionIndex: number | string;
  region: MapRegionVector;
};

export type ValidateMatchItMetadataInput = {
  expectedRegionCount?: number;
  knowledgeSet: GeographyKnowledgeSet;
  mapRegions: MapRegionVector[];
};

const DEFAULT_EXPECTED_REGION_COUNT = 34;

export const MATCH_IT_MODE_DEFINITIONS: MatchItModeDefinition[] = [
  {
    id: "capital",
    label: "省会",
    targetLabel: "省会",
    prompt: "匹配省级行政区与省会",
    emptyOptionLabel: "选择省会",
  },
  {
    id: "abbreviation",
    label: "简称",
    targetLabel: "简称",
    prompt: "匹配省级行政区与简称",
    emptyOptionLabel: "选择简称",
  },
  {
    id: "region",
    label: "地理分区",
    targetLabel: "地理分区",
    prompt: "匹配省级行政区与地理分区",
    emptyOptionLabel: "选择地区",
  },
];

export function getMatchItModeDefinition(kind: MatchItKind) {
  return MATCH_IT_MODE_DEFINITIONS.find((definition) => definition.id === kind) ?? MATCH_IT_MODE_DEFINITIONS[0];
}

export function validateMatchItMetadata({
  expectedRegionCount = DEFAULT_EXPECTED_REGION_COUNT,
  knowledgeSet,
  mapRegions,
}: ValidateMatchItMetadataInput): MatchItMetadataValidation {
  const issues: string[] = [];
  const knowledgeById = createKnowledgeMap(knowledgeSet);

  if (mapRegions.length !== expectedRegionCount) {
    issues.push(`地图区域数量应为 ${expectedRegionCount}，当前为 ${mapRegions.length}。`);
  }

  for (const mapRegion of mapRegions) {
    const knowledge = knowledgeById.get(mapRegion.id);

    if (!knowledge) {
      issues.push(`${mapRegion.name} 缺少结构化知识元数据。`);
      continue;
    }

    const missingFields = getMissingRequiredFields(knowledge);
    if (missingFields.length > 0) {
      issues.push(`${knowledge.name} 缺少字段：${missingFields.join("、")}。`);
    }
  }

  return {
    ok: issues.length === 0,
    expectedRegionCount,
    actualRegionCount: mapRegions.length,
    issues,
  };
}

export function generateMatchQuestion({
  kind,
  knowledgeSet,
  questionIndex,
  regions,
}: GenerateMatchQuestionInput): MatchQuestion {
  const knowledgeById = createKnowledgeMap(knowledgeSet);
  const pairs = regions.map((region) => createMatchPair(kind, getRequiredKnowledge(region, knowledgeById)));
  const options = createMatchOptions(kind, pairs, knowledgeSet);
  const definition = getMatchItModeDefinition(kind);

  return {
    id: `match-${kind}-${questionIndex}-${regions.map((region) => region.id).join("-")}`,
    type: "match",
    prompt: definition.prompt,
    regionIds: regions.map((region) => region.id),
    pairs,
    options,
  };
}

export function generateSingleMatchQuestion({
  allRegions,
  kind,
  knowledgeSet,
  optionCount = 4,
  questionIndex,
  region,
}: GenerateSingleMatchQuestionInput): MatchQuestion {
  const knowledgeById = createKnowledgeMap(knowledgeSet);
  const knowledge = getRequiredKnowledge(region, knowledgeById);
  const pair = createMatchPair(kind, knowledge);
  const definition = getMatchItModeDefinition(kind);

  return {
    id: `match-${kind}-${questionIndex}-${region.id}`,
    type: "match",
    prompt: `选择 ${region.name} 的${definition.targetLabel}`,
    regionIds: [region.id],
    pairs: [pair],
    options: createFocusedMatchOptions(kind, knowledge, allRegions, knowledgeSet, optionCount),
  };
}

export function getMatchAnswerLabel(kind: MatchItKind, region: GeographyRegionKnowledge) {
  switch (kind) {
    case "capital":
      return region.capital;
    case "abbreviation":
      return region.abbreviation.join(" / ");
    case "region":
      return CHINA_GEOGRAPHIC_REGION_LABELS[region.region];
  }
}

function createMatchPair(kind: MatchItKind, region: GeographyRegionKnowledge): MatchPair {
  return {
    promptId: `${kind}-${region.id}`,
    prompt: region.name,
    sourceRegionId: region.id,
    targetRegionId: createMatchAnswerId(kind, region),
    targetLabel: getMatchAnswerLabel(kind, region),
  };
}

function createMatchOptions(
  kind: MatchItKind,
  pairs: MatchPair[],
  knowledgeSet: GeographyKnowledgeSet,
): MatchOption[] {
  if (kind === "region") {
    const availableRegions = new Set(knowledgeSet.regions.map((region) => region.region));
    return CHINA_GEOGRAPHIC_REGION_ORDER.filter((region) => availableRegions.has(region)).map((region) => ({
      id: createRegionAnswerId(region),
      label: CHINA_GEOGRAPHIC_REGION_LABELS[region],
    }));
  }

  return rotateOptions(
    takeUniqueOptions(
      pairs.map((pair) => ({
        id: pair.targetRegionId,
        label: pair.targetLabel,
      })),
    ),
    `${kind}-${pairs.map((pair) => pair.promptId).join("-")}`,
  );
}

function createFocusedMatchOptions(
  kind: MatchItKind,
  targetRegion: GeographyRegionKnowledge,
  allRegions: MapRegionVector[],
  knowledgeSet: GeographyKnowledgeSet,
  optionCount: number,
) {
  if (kind === "region") {
    return createMatchOptions(kind, [createMatchPair(kind, targetRegion)], knowledgeSet);
  }

  const knowledgeById = createKnowledgeMap(knowledgeSet);
  const candidateIds = [
    targetRegion.id,
    ...targetRegion.commonConfusions
      .map((confusion) => confusion.withId)
      .filter((regionId): regionId is string => Boolean(regionId)),
    ...targetRegion.neighbors
      .map((neighbor) => neighbor.id)
      .filter((regionId): regionId is string => Boolean(regionId)),
    ...knowledgeSet.regions
      .filter((region) => region.region === targetRegion.region && region.id !== targetRegion.id)
      .map((region) => region.id),
    ...allRegions.map((region) => region.id),
  ];
  const options = takeUniqueOptions(
    candidateIds
      .map((regionId) => knowledgeById.get(regionId))
      .filter((region): region is GeographyRegionKnowledge => Boolean(region))
      .map((region) => ({
        id: createMatchAnswerId(kind, region),
        label: getMatchAnswerLabel(kind, region),
      })),
  ).slice(0, optionCount);

  return rotateOptions(options, `${kind}-${targetRegion.id}`);
}

function getMissingRequiredFields(region: GeographyRegionKnowledge) {
  const missingFields: string[] = [];

  if (!region.name.trim()) {
    missingFields.push("name");
  }

  if (!region.capital.trim()) {
    missingFields.push("capital");
  }

  if (!region.abbreviation.some((abbreviation) => abbreviation.trim())) {
    missingFields.push("abbreviation");
  }

  if (!isKnownChinaRegion(region.region)) {
    missingFields.push("region");
  }

  return missingFields;
}

function createKnowledgeMap(knowledgeSet: GeographyKnowledgeSet) {
  return new Map(knowledgeSet.regions.map((region) => [region.id, region]));
}

function getRequiredKnowledge(
  mapRegion: MapRegionVector,
  knowledgeById: Map<string, GeographyRegionKnowledge>,
) {
  const knowledge = knowledgeById.get(mapRegion.id);

  if (!knowledge) {
    throw new Error(`Missing structured geography metadata for ${mapRegion.id}`);
  }

  return knowledge;
}

function createMatchAnswerId(kind: MatchItKind, region: GeographyRegionKnowledge) {
  if (kind === "region") {
    return createRegionAnswerId(region.region);
  }

  return `${kind}:${region.id}`;
}

function createRegionAnswerId(region: ChinaGeographicRegion) {
  return `region:${region}`;
}

function isKnownChinaRegion(region: ChinaGeographicRegion) {
  return CHINA_GEOGRAPHIC_REGION_ORDER.includes(region);
}

function takeUniqueOptions(options: MatchOption[]) {
  const seen = new Set<string>();
  const output: MatchOption[] = [];

  for (const option of options) {
    if (seen.has(option.id)) {
      continue;
    }

    seen.add(option.id);
    output.push(option);
  }

  return output;
}

function rotateOptions(options: MatchOption[], seed: string) {
  if (options.length <= 1) {
    return options;
  }

  const offset = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;

  return [...options.slice(offset), ...options.slice(0, offset)];
}
