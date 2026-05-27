import { CHINA_GEOGRAPHIC_REGION_LABELS, CHINA_PROVINCIAL_REGION_KNOWLEDGE } from "../geography";
import type { ChinaGeographicRegion } from "../geography";

export type ChinaProvinceLevel = {
  description: string;
  id: string;
  regionIds: string[];
  title: string;
};

const LEVEL_REGION_ORDER: ChinaGeographicRegion[] = [
  "northeast",
  "north",
  "east",
  "central",
  "south",
  "southwest",
  "northwest",
];

export const CHINA_PROVINCE_LEVELS: ChinaProvinceLevel[] = [
  ...LEVEL_REGION_ORDER.map((region) => createRegionLevel(region)),
  {
    id: "national-mixed",
    title: "全国混合挑战",
    description: "随机混合全国省级行政区，适合作为阶段复盘。",
    regionIds: CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.map((item) => item.id),
  },
];

function createRegionLevel(region: ChinaGeographicRegion): ChinaProvinceLevel {
  const regionIds = CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions
    .filter((item) => item.region === region)
    .map((item) => item.id);

  return {
    id: `region-${region}`,
    title: CHINA_GEOGRAPHIC_REGION_LABELS[region],
    description: `集中练习${CHINA_GEOGRAPHIC_REGION_LABELS[region]}，先完成小范围定位再进入混合训练。`,
    regionIds,
  };
}
