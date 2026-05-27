import { CHINA_PROVINCIAL_REGION_KNOWLEDGE } from "../../data/geography";
import { CHINA_PROVINCE_MODE } from "../../data/modes/chinaProvinceMode";
import type { GeoFeature, GeoLayer } from "../../geo";
import {
  generateSingleMatchQuestion,
  getHintsForRegion,
  getMatchItModeDefinition,
  generateNameQuestion,
  type GeoContentPackage,
  type GeoQuestionFactory,
} from "../../training";
import type { MapRegionVector } from "../../types/training";

export const CHINA_PROVINCE_LAYER_ID = "china-provinces";

const provinceById = new Map(CHINA_PROVINCE_MODE.regions.map((region) => [region.id, region]));
const knowledgeById = new Map(CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.map((region) => [region.id, region]));

const chinaProvinceQuestionFactory: GeoQuestionFactory = {
  createQuestion({ task }) {
    const region = getRequiredProvinceRegion(task.targetId);

    if (task.type === "locate") {
      return {
        id: `${task.id}:question`,
        type: "locate",
        prompt: `请在地图上点击：${region.name}`,
        regionIds: [region.id],
        targetName: region.name,
        targetRegionId: region.id,
      };
    }

    if (task.type === "name") {
      return {
        ...generateNameQuestion({
          allRegions: CHINA_PROVINCE_MODE.regions,
          knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
          region,
        }),
        id: `${task.id}:question`,
      };
    }

    if (task.type === "match") {
      return generateSingleMatchQuestion({
        allRegions: CHINA_PROVINCE_MODE.regions,
        kind: task.matchKind ?? "capital",
        knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
        questionIndex: task.id,
        region,
      });
    }

    return null;
  },
  getHints({ task }) {
    return getHintsForRegion({
      knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
      regionId: task.targetId,
    });
  },
  getTaskTypeLabel(task) {
    if (task.type === "locate") {
      return "定位";
    }

    if (task.type === "name") {
      return "识名";
    }

    return getMatchItModeDefinition(task.matchKind ?? "capital").targetLabel;
  },
};

export const CHINA_PROVINCE_LAYER: GeoLayer = {
  featureType: "area",
  features: CHINA_PROVINCE_MODE.regions.map(createProvinceFeature),
  id: CHINA_PROVINCE_LAYER_ID,
  name: "省级行政区",
  selectable: true,
  visibleByDefault: true,
};

export const CHINA_PROVINCE_CONTENT_PACKAGE: GeoContentPackage = {
  defaultTarget: {
    category: "province",
    layerId: CHINA_PROVINCE_LAYER_ID,
  },
  id: "china-province-content",
  layers: [CHINA_PROVINCE_LAYER],
  mode: CHINA_PROVINCE_MODE,
  questionFactory: chinaProvinceQuestionFactory,
  resolveMapRegion: (featureId) => provinceById.get(featureId) ?? null,
  title: "中国省份内容包",
};

function createProvinceFeature(region: MapRegionVector): GeoFeature {
  const knowledge = knowledgeById.get(region.id);

  return {
    aliases: knowledge?.abbreviation,
    attributes: knowledge
      ? {
          capital: knowledge.capital,
          region: knowledge.region,
          terrain: knowledge.terrain,
        }
      : undefined,
    category: "province",
    commonConfusions: knowledge?.commonConfusions
      .map((confusion) => confusion.withId)
      .filter((regionId): regionId is string => Boolean(regionId)),
    examKeywords: knowledge?.examKeywords,
    geometry: {
      paths: region.paths,
      type: "area",
    },
    id: region.id,
    label: region.label,
    layerId: CHINA_PROVINCE_LAYER_ID,
    name: region.name,
  };
}

function getRequiredProvinceRegion(featureId: string) {
  const region = provinceById.get(featureId);

  if (!region) {
    throw new Error(`Missing province map region for feature "${featureId}".`);
  }

  return region;
}
