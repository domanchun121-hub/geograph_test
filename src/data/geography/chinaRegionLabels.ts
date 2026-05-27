import type { ChinaGeographicRegion } from "./types";

export const CHINA_GEOGRAPHIC_REGION_ORDER: ChinaGeographicRegion[] = [
  "north",
  "northeast",
  "east",
  "central",
  "south",
  "southwest",
  "northwest",
];

export const CHINA_GEOGRAPHIC_REGION_LABELS = {
  north: "华北地区",
  northeast: "东北地区",
  east: "华东地区",
  central: "华中地区",
  south: "华南地区",
  southwest: "西南地区",
  northwest: "西北地区",
} satisfies Record<ChinaGeographicRegion, string>;
