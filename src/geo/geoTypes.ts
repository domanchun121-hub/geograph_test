export type GeoFeatureCategory =
  | "province"
  | "city"
  | "river"
  | "mountain"
  | "terrain"
  | "lake"
  | "climate"
  | "industry"
  | "resource"
  | "transport"
  | "landmark";

export type GeoGeometryType = "area" | "line" | "point";

export type GeoPoint = {
  x: number;
  y: number;
};

export type GeoBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type GeoLabel = GeoPoint & {
  text?: string;
};

export type GeoGeometry =
  | {
      paths: string[];
      type: "area";
    }
  | {
      paths: string[];
      type: "line";
    }
  | {
      type: "point";
      x: number;
      y: number;
    };

export type GeoRelationType =
  | "located_in"
  | "contains"
  | "flows_through"
  | "borders"
  | "belongs_to"
  | "affects"
  | "supports_industry"
  | "exam_association";

export type GeoRelation = {
  note?: string;
  targetId: string;
  type: GeoRelationType;
};

export type GeoFeature = {
  aliases?: string[];
  attributes?: Record<string, string | string[]>;
  bounds?: GeoBounds;
  category: GeoFeatureCategory;
  commonConfusions?: string[];
  examKeywords?: string[];
  geometry: GeoGeometry;
  id: string;
  label?: GeoLabel;
  layerId: string;
  name: string;
  relations?: GeoRelation[];
};

export type GeoLayer = {
  featureType: GeoGeometryType;
  features: GeoFeature[];
  id: string;
  name: string;
  selectable: boolean;
  visibleByDefault: boolean;
};
