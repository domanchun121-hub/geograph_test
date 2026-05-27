import {
  CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE_ID,
} from "./chinaPhysicalGeography";
import type { GeometryRef, PhysicalGeographyGeometryReferenceSet } from "./types";

export const CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_DATASET_ID =
  "china-physical-geography-geometry-v1";

const GEOMETRY_SOURCE_FILE = "src/data/geography/chinaPhysicalGeographyGeometry.ts";

function terrainGeometryRef(featureId: string): GeometryRef {
  return {
    datasetId: CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_DATASET_ID,
    featureId,
    sourceFile: GEOMETRY_SOURCE_FILE,
    sourceType: "schematic-polygon",
    note: "Placeholder reference for a future physical-geography polygon layer; metadata does not embed geometry.",
  };
}

function riverGeometryRef(featureId: string): GeometryRef {
  return {
    datasetId: CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_DATASET_ID,
    featureId,
    sourceFile: GEOMETRY_SOURCE_FILE,
    sourceType: "schematic-line",
    note: "Placeholder reference for a future physical-geography river line layer; metadata does not embed geometry.",
  };
}

export const CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_REFS: PhysicalGeographyGeometryReferenceSet = {
  id: CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_DATASET_ID,
  knowledgeSetId: CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE_ID,
  refs: Object.fromEntries(
    CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE.features.map((feature) => [
      feature.id,
      feature.kind === "river" ? riverGeometryRef(feature.id) : terrainGeometryRef(feature.id),
    ]),
  ),
};

export function getChinaPhysicalFeatureGeometryRef(featureId: string) {
  return CHINA_PHYSICAL_GEOGRAPHY_GEOMETRY_REFS.refs[featureId];
}
