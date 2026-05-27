export type GeographyRegionCategory =
  | "province"
  | "autonomous-region"
  | "municipality"
  | "special-administrative-region";

export type ChinaGeographicRegion =
  | "north"
  | "northeast"
  | "east"
  | "central"
  | "south"
  | "southwest"
  | "northwest";

export type TrainingDifficulty = 1 | 2 | 3 | 4 | 5;

export type NeighborKind =
  | "provincial-level-region"
  | "country"
  | "sea"
  | "strait";

export type NeighborRelation = "land" | "water" | "nearby";

export type NeighborRef = {
  id?: string;
  name: string;
  kind: NeighborKind;
  relation: NeighborRelation;
};

export type CommonConfusion = {
  withId?: string;
  withName: string;
  reason: string;
  tip?: string;
};

export type GeometryRef = {
  datasetId: string;
  featureId: string;
  sourceFile: string;
  sourceType: "svg-path" | "schematic-line" | "schematic-polygon";
  note?: string;
};

export type GeographyRegionKnowledge = {
  id: string;
  name: string;
  category: GeographyRegionCategory;
  region: ChinaGeographicRegion;
  capital: string;
  abbreviation: string[];
  neighbors: NeighborRef[];
  terrain: string[];
  rivers: string[];
  industries: string[];
  landmarks: string[];
  examKeywords: string[];
  commonConfusions: CommonConfusion[];
  difficulty: TrainingDifficulty;
  geometryRef: GeometryRef;
};

export type GeographyKnowledgeSet = {
  id: string;
  name: string;
  scope: "china-provincial-level";
  geometryDatasetId: string;
  regions: GeographyRegionKnowledge[];
};

export type ChinaPhysicalFeatureKind = "terrain-region" | "river";

export type ChinaTerrainFeatureCategory = "plateau" | "basin" | "plain" | "hill";

export type ChinaRiverFeatureCategory = "river";

export type PhysicalGeographyFeatureKnowledge = {
  id: string;
  name: string;
  kind: ChinaPhysicalFeatureKind;
  category: ChinaTerrainFeatureCategory | ChinaRiverFeatureCategory;
  aliases: string[];
  regions: ChinaGeographicRegion[];
  locationSummary: string;
  relatedProvinceIds: string[];
  relatedTerrainIds: string[];
  relatedRiverIds: string[];
  examKeywords: string[];
  commonConfusions: CommonConfusion[];
  difficulty: TrainingDifficulty;
};

export type PhysicalGeographyKnowledgeSet = {
  id: string;
  name: string;
  scope: "china-physical-geography";
  features: PhysicalGeographyFeatureKnowledge[];
};

export type PhysicalGeographyGeometryReferenceSet = {
  id: string;
  knowledgeSetId: string;
  refs: Record<string, GeometryRef>;
};
