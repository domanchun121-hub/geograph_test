import {
  CHINA_GEOGRAPHIC_REGION_LABELS,
  CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  type GeographyKnowledgeSet,
  type GeographyRegionKnowledge,
} from "../data/geography";

export type HintLevel = 1 | 2 | 3 | 4;

export type TrainingHint = {
  level: HintLevel;
  label: string;
  text: string;
};

export type GetHintsForRegionOptions = {
  knowledgeSet?: GeographyKnowledgeSet;
  regionId: string;
};

export function getHintsForRegion({
  knowledgeSet = CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  regionId,
}: GetHintsForRegionOptions): TrainingHint[] {
  // Hints are progressive: broad location first, direct answer last.
  const region = knowledgeSet.regions.find((item) => item.id === regionId);

  if (!region) {
    return [];
  }

  return [
    createMacroRegionHint(region),
    createNeighborHint(region),
    createAttributeHint(region),
    createAnswerHint(region),
  ];
}

function createMacroRegionHint(region: GeographyRegionKnowledge): TrainingHint {
  return {
    level: 1,
    label: "大区线索",
    text: `它属于${CHINA_GEOGRAPHIC_REGION_LABELS[region.region]}。`,
  };
}

function createNeighborHint(region: GeographyRegionKnowledge): TrainingHint {
  const neighborNames = region.neighbors
    .filter((neighbor) => neighbor.kind === "provincial-level-region")
    .slice(0, 3)
    .map((neighbor) => neighbor.name)
    .join("、");

  return {
    level: 2,
    label: "相邻线索",
    text: neighborNames ? `它和 ${neighborNames} 相邻或相近。` : "它的位置比较特殊，注意岛屿或特别行政区线索。",
  };
}

function createAttributeHint(region: GeographyRegionKnowledge): TrainingHint {
  const keyword = region.examKeywords[0] ?? region.terrain[0] ?? region.capital;

  return {
    level: 3,
    label: "关键词线索",
    text: `常见关键词：${keyword}；省会/行政中心：${region.capital}。`,
  };
}

function createAnswerHint(region: GeographyRegionKnowledge): TrainingHint {
  return {
    level: 4,
    label: "答案线索",
    text: `答案是：${region.name}。`,
  };
}
