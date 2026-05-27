import {
  CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  type GeographyKnowledgeSet,
  type GeographyRegionKnowledge,
  type PhysicalGeographyFeatureKnowledge,
  type PhysicalGeographyKnowledgeSet,
} from "../data/geography";
import type {
  QuestionDifficulty,
  ReasoningChainLink,
  ReasoningQuestion,
  ReasoningQuestionFormat,
} from "./types";

const DEFAULT_OPTION_COUNT = 4;

export type ReasoningTemplateId =
  | "terrain-climate-agriculture"
  | "river-city-transport"
  | "resources-industry";

export type ReasoningTemplateDefinition = {
  id: ReasoningTemplateId;
  label: string;
};

export type ReasoningChain = {
  id: string;
  templateId: ReasoningTemplateId;
  sourceName: string;
  regionIds: string[];
  links: ReasoningChainLink[];
  explanation: string;
  examKeywords: string[];
  difficulty?: QuestionDifficulty;
};

export type GenerateReasoningChainsInput = {
  geographyKnowledgeSet?: GeographyKnowledgeSet;
  physicalKnowledgeSet?: PhysicalGeographyKnowledgeSet;
  templateIds?: readonly ReasoningTemplateId[];
};

export type GenerateReasoningQuestionBankInput = GenerateReasoningChainsInput & {
  formats?: readonly ReasoningQuestionFormat[];
  optionCount?: number;
};

type ResourceIndustryRule = {
  id: string;
  resource: string;
  cues: string[];
  industry: string;
  industryCues: string[];
};

export const REASONING_TEMPLATES: Record<ReasoningTemplateId, ReasoningTemplateDefinition> = {
  "terrain-climate-agriculture": {
    id: "terrain-climate-agriculture",
    label: "地形 -> 气候 -> 农业",
  },
  "river-city-transport": {
    id: "river-city-transport",
    label: "河流 -> 城市 -> 交通",
  },
  "resources-industry": {
    id: "resources-industry",
    label: "资源 -> 工业",
  },
};

const REASONING_TEMPLATE_IDS = Object.keys(REASONING_TEMPLATES) as ReasoningTemplateId[];

const DEFAULT_FORMATS: ReasoningQuestionFormat[] = ["multiple-choice", "fill-missing-link"];

const RESOURCE_INDUSTRY_RULES: ResourceIndustryRule[] = [
  {
    id: "coal",
    resource: "煤炭",
    cues: ["煤炭", "煤化工", "能源"],
    industry: "能源工业",
    industryCues: ["煤化工", "能源", "焦化"],
  },
  {
    id: "oil-gas",
    resource: "石油天然气",
    cues: ["石油天然气", "石油", "天然气", "石化"],
    industry: "石油化工",
    industryCues: ["石油化工", "石化"],
  },
  {
    id: "rare-earth",
    resource: "稀土",
    cues: ["稀土"],
    industry: "稀土工业",
    industryCues: ["稀土", "有色金属"],
  },
  {
    id: "salt-lake",
    resource: "盐湖",
    cues: ["盐湖", "聚宝盆"],
    industry: "盐湖化工",
    industryCues: ["盐湖化工", "化工"],
  },
  {
    id: "nonferrous-metal",
    resource: "有色金属",
    cues: ["有色金属"],
    industry: "有色金属工业",
    industryCues: ["有色金属", "新材料"],
  },
  {
    id: "hydropower",
    resource: "水能",
    cues: ["水能", "水电", "清洁能源"],
    industry: "清洁能源",
    industryCues: ["水电", "清洁能源", "新能源"],
  },
];

export function generateReasoningQuestionBank({
  formats = DEFAULT_FORMATS,
  geographyKnowledgeSet = CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  optionCount = DEFAULT_OPTION_COUNT,
  physicalKnowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  templateIds = REASONING_TEMPLATE_IDS,
}: GenerateReasoningQuestionBankInput = {}) {
  const chains = generateReasoningChains({
    geographyKnowledgeSet,
    physicalKnowledgeSet,
    templateIds,
  });

  return chains.flatMap((chain) =>
    formats.map((format) => createReasoningQuestion(chain, chains, format, optionCount)),
  );
}

export function generateReasoningChains({
  geographyKnowledgeSet = CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  physicalKnowledgeSet = CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE,
  templateIds = REASONING_TEMPLATE_IDS,
}: GenerateReasoningChainsInput = {}) {
  const templateIdSet = new Set(templateIds);
  const provinceById = new Map(geographyKnowledgeSet.regions.map((region) => [region.id, region]));
  const chains = [
    ...buildTerrainClimateAgricultureChains(physicalKnowledgeSet),
    ...buildRiverCityTransportChains(physicalKnowledgeSet, provinceById),
    ...buildResourceIndustryChains(geographyKnowledgeSet, physicalKnowledgeSet, provinceById),
  ];

  return chains.filter((chain) => templateIdSet.has(chain.templateId));
}

export function createReasoningQuestion(
  chain: ReasoningChain,
  allChains: ReasoningChain[],
  format: ReasoningQuestionFormat,
  optionCount = DEFAULT_OPTION_COUNT,
): ReasoningQuestion {
  return format === "multiple-choice"
    ? createMultipleChoiceReasoningQuestion(chain, allChains, optionCount)
    : createFillMissingLinkReasoningQuestion(chain, allChains, optionCount);
}

function buildTerrainClimateAgricultureChains(
  physicalKnowledgeSet: PhysicalGeographyKnowledgeSet,
) {
  return physicalKnowledgeSet.features
    .filter((feature) => feature.kind === "terrain-region")
    .map((feature) => {
      const climate = inferClimate(feature);

      if (!climate) {
        return null;
      }

      const agriculture = inferAgriculture(feature, climate);

      if (!agriculture) {
        return null;
      }

      return {
        id: `terrain-climate-agriculture-${feature.id}`,
        templateId: "terrain-climate-agriculture",
        sourceName: feature.name,
        regionIds: [feature.id, ...feature.relatedProvinceIds],
        links: [
          createPhysicalLink(feature.id, feature.name, "cause"),
          createConceptLink(`${feature.id}-climate`, climate, "intermediate"),
          createConceptLink(`${feature.id}-agriculture`, agriculture, "effect"),
        ],
        explanation: `${feature.name}影响气候，气候制约农业；答题抓“地形-气候-农业”。`,
        examKeywords: feature.examKeywords,
        difficulty: feature.difficulty,
      } satisfies ReasoningChain;
    })
    .filter(isPresent);
}

function buildRiverCityTransportChains(
  physicalKnowledgeSet: PhysicalGeographyKnowledgeSet,
  provinceById: Map<string, GeographyRegionKnowledge>,
) {
  return physicalKnowledgeSet.features
    .filter((feature) => feature.kind === "river")
    .map((feature) => {
      const province = selectTransportProvince(feature, provinceById);

      if (!province) {
        return null;
      }

      const transport = inferTransport(feature, province);
      return {
        id: `river-city-transport-${feature.id}-${province.id}`,
        templateId: "river-city-transport",
        sourceName: feature.name,
        regionIds: [feature.id, province.id],
        links: [
          createPhysicalLink(feature.id, feature.name, "cause"),
          createProvinceLink(province.id, `${province.capital}（${province.name}）`, "intermediate"),
          createConceptLink(`${feature.id}-${province.id}-transport`, transport, "effect"),
        ],
        explanation: `${feature.name}联系沿线城市，带动${transport}；答题抓“河流-城市-交通”。`,
        examKeywords: [...feature.examKeywords, ...province.examKeywords],
        difficulty: Math.min(feature.difficulty + 1, 5) as QuestionDifficulty,
      } satisfies ReasoningChain;
    })
    .filter(isPresent);
}

function buildResourceIndustryChains(
  geographyKnowledgeSet: GeographyKnowledgeSet,
  physicalKnowledgeSet: PhysicalGeographyKnowledgeSet,
  provinceById: Map<string, GeographyRegionKnowledge>,
) {
  const provinceChains = geographyKnowledgeSet.regions
    .map((province) => createResourceIndustryChainFromProvince(province))
    .filter(isPresent);
  const physicalFeatureChains = physicalKnowledgeSet.features
    .map((feature) => createResourceIndustryChainFromPhysicalFeature(feature, provinceById))
    .filter(isPresent);

  return dedupeChainsById([...provinceChains, ...physicalFeatureChains]);
}

function createResourceIndustryChainFromProvince(
  province: GeographyRegionKnowledge,
): ReasoningChain | null {
  const rule = findResourceIndustryRule(collectProvinceText(province));

  if (!rule) {
    return null;
  }

  const industry = inferIndustry(province.industries, rule);
  return {
    id: `resources-industry-province-${province.id}-${rule.id}`,
    templateId: "resources-industry",
    sourceName: province.name,
    regionIds: [province.id],
    links: [
      createConceptLink(`${province.id}-${rule.id}-resource`, `${rule.resource}资源`, "cause"),
      createProvinceLink(province.id, industry, "effect"),
    ],
    explanation: `${province.name}依托${rule.resource}资源发展${industry}；答题写“资源+工业”。`,
    examKeywords: province.examKeywords,
    difficulty: province.difficulty,
  };
}

function createResourceIndustryChainFromPhysicalFeature(
  feature: PhysicalGeographyFeatureKnowledge,
  provinceById: Map<string, GeographyRegionKnowledge>,
): ReasoningChain | null {
  const rule = findResourceIndustryRule(collectFeatureText(feature));

  if (!rule) {
    return null;
  }

  const relatedProvince = feature.relatedProvinceIds
    .map((provinceId) => provinceById.get(provinceId))
    .find((province): province is GeographyRegionKnowledge => Boolean(province));
  const industry = relatedProvince ? inferIndustry(relatedProvince.industries, rule) : rule.industry;

  return {
    id: `resources-industry-physical-${feature.id}-${rule.id}`,
    templateId: "resources-industry",
    sourceName: feature.name,
    regionIds: [feature.id, ...feature.relatedProvinceIds],
    links: [
      createPhysicalLink(feature.id, `${rule.resource}资源`, "cause"),
      createConceptLink(`${feature.id}-${rule.id}-industry`, industry, "effect"),
    ],
    explanation: `${feature.name}的${rule.resource}资源可带动${industry}；答题写“资源+工业”。`,
    examKeywords: feature.examKeywords,
    difficulty: feature.difficulty,
  };
}

function createMultipleChoiceReasoningQuestion(
  chain: ReasoningChain,
  allChains: ReasoningChain[],
  optionCount: number,
): ReasoningQuestion {
  const correctAnswer = formatChainLabel(chain);
  const options = rotateOptions(
    takeUniqueStrings(
      [
        correctAnswer,
        ...allChains
          .filter((candidate) => candidate.id !== chain.id && candidate.templateId === chain.templateId)
          .map(formatChainLabel),
        ...allChains.filter((candidate) => candidate.id !== chain.id).map(formatChainLabel),
      ],
      optionCount,
    ),
    chain.id,
  );

  return {
    id: `reasoning-mcq-${chain.id}`,
    type: "reasoning",
    format: "multiple-choice",
    templateId: chain.templateId,
    prompt: `关于“${chain.sourceName}”，哪条因果链正确？`,
    stem: `关于“${chain.sourceName}”，哪条因果链正确？`,
    regionIds: chain.regionIds,
    chain: chain.links,
    acceptedAnswers: [correctAnswer],
    options,
    explanation: chain.explanation,
    difficulty: chain.difficulty,
    examKeywords: chain.examKeywords,
  };
}

function createFillMissingLinkReasoningQuestion(
  chain: ReasoningChain,
  allChains: ReasoningChain[],
  optionCount: number,
): ReasoningQuestion {
  const missingLinkIndex = getMissingLinkIndex(chain);
  const correctAnswer = chain.links[missingLinkIndex]?.label ?? "";
  const maskedChain = chain.links
    .map((link, index) => (index === missingLinkIndex ? "____" : link.label))
    .join(" -> ");
  const options = rotateOptions(
    takeUniqueStrings(
      [
        correctAnswer,
        ...allChains
          .filter((candidate) => candidate.id !== chain.id && candidate.templateId === chain.templateId)
          .map((candidate) => candidate.links[missingLinkIndex]?.label)
          .filter((label): label is string => Boolean(label)),
        ...allChains
          .filter((candidate) => candidate.id !== chain.id)
          .map((candidate) => candidate.links[missingLinkIndex]?.label)
          .filter((label): label is string => Boolean(label)),
      ],
      optionCount,
    ),
    `${chain.id}-${missingLinkIndex}`,
  );

  return {
    id: `reasoning-fill-${chain.id}`,
    type: "reasoning",
    format: "fill-missing-link",
    templateId: chain.templateId,
    prompt: `补全因果链：${maskedChain}`,
    stem: `补全因果链：${maskedChain}`,
    regionIds: chain.regionIds,
    chain: chain.links,
    acceptedAnswers: [correctAnswer],
    options,
    explanation: chain.explanation,
    missingLinkIndex,
    difficulty: chain.difficulty,
    examKeywords: chain.examKeywords,
  };
}

function inferClimate(feature: PhysicalGeographyFeatureKnowledge) {
  const text = collectFeatureText(feature);

  if (includesAnyText(text, ["高寒"])) {
    return "高寒气候";
  }

  if (includesAnyText(text, ["温带大陆性气候", "内流区", "沙漠"])) {
    return "温带大陆性气候";
  }

  if (includesAnyText(text, ["亚热带湿润", "亚热带季风", "湿润盆地"])) {
    return "亚热带季风气候";
  }

  if (feature.category === "plain" && feature.regions.includes("northeast")) {
    return "温带季风气候";
  }

  if (feature.category === "basin" && feature.regions.includes("northwest")) {
    return "干旱、温差大";
  }

  if (feature.category === "hill") {
    return "亚热带季风气候";
  }

  return null;
}

function inferAgriculture(feature: PhysicalGeographyFeatureKnowledge, climate: string) {
  const text = collectFeatureText(feature);

  if (includesAnyText(text, ["绿洲农业"])) {
    return "绿洲农业";
  }

  if (includesAnyText(text, ["商品粮基地", "黑土"])) {
    return "商品粮基地";
  }

  if (includesAnyText(text, ["冬小麦"])) {
    return "冬小麦种植";
  }

  if (includesAnyText(text, ["鱼米之乡", "湖泊众多"])) {
    return "水稻种植和淡水养殖";
  }

  if (includesAnyText(text, ["茶叶"])) {
    return "茶叶种植";
  }

  if (includesAnyText(text, ["成都平原", "紫色盆地"])) {
    return "水稻农业";
  }

  if (includesAnyText(text, ["喀斯特", "地表崎岖"])) {
    return "山地农业";
  }

  if (includesAnyText(text, ["草原"]) || climate === "高寒气候") {
    return "畜牧业";
  }

  if (feature.category === "plain") {
    return "种植业";
  }

  return null;
}

function selectTransportProvince(
  river: PhysicalGeographyFeatureKnowledge,
  provinceById: Map<string, GeographyRegionKnowledge>,
) {
  const candidates = river.relatedProvinceIds
    .map((provinceId) => provinceById.get(provinceId))
    .filter((province): province is GeographyRegionKnowledge => Boolean(province));

  return (
    candidates.find((province) => provinceHasRiver(province, river) && hasTransportCue(province, river)) ??
    candidates.find((province) => hasTransportCue(province, river)) ??
    candidates.find((province) => provinceHasRiver(province, river)) ??
    candidates[0] ??
    null
  );
}

function inferTransport(
  river: PhysicalGeographyFeatureKnowledge,
  province: GeographyRegionKnowledge,
) {
  const text = `${collectFeatureText(river)} ${collectProvinceText(province)}`;

  if (includesAnyText(text, ["黄金水道", "航运"])) {
    return "航运发展";
  }

  if (includesAnyText(text, ["港口", "入海口"])) {
    return "港口物流";
  }

  if (includesAnyText(text, ["交通枢纽", "交通物流"])) {
    return "交通枢纽";
  }

  return "区域交通联系";
}

function hasTransportCue(
  province: GeographyRegionKnowledge,
  river: PhysicalGeographyFeatureKnowledge,
) {
  return includesAnyText(`${collectProvinceText(province)} ${collectFeatureText(river)}`, [
    "航运",
    "港口",
    "交通",
    "物流",
    "入海口",
    "交汇",
    "黄金水道",
  ]);
}

function provinceHasRiver(
  province: GeographyRegionKnowledge,
  river: PhysicalGeographyFeatureKnowledge,
) {
  const riverNames = [river.name, ...river.aliases];

  return province.rivers.some((provinceRiver) =>
    riverNames.some((riverName) => provinceRiver.includes(riverName) || riverName.includes(provinceRiver)),
  );
}

function findResourceIndustryRule(text: string) {
  return RESOURCE_INDUSTRY_RULES.find((rule) => includesAnyText(text, rule.cues));
}

function inferIndustry(industries: string[], rule: ResourceIndustryRule) {
  return industries.find((industry) => includesAnyText(industry, rule.industryCues)) ?? rule.industry;
}

function createPhysicalLink(
  sourceId: string,
  label: string,
  role: ReasoningChainLink["role"],
): ReasoningChainLink {
  return {
    id: `physical:${sourceId}:${role}`,
    label,
    role,
    sourceId,
    sourceType: "physical-feature",
  };
}

function createProvinceLink(
  sourceId: string,
  label: string,
  role: ReasoningChainLink["role"],
): ReasoningChainLink {
  return {
    id: `province:${sourceId}:${role}`,
    label,
    role,
    sourceId,
    sourceType: "province",
  };
}

function createConceptLink(
  id: string,
  label: string,
  role: ReasoningChainLink["role"],
): ReasoningChainLink {
  return {
    id: `concept:${id}`,
    label,
    role,
    sourceType: "concept",
  };
}

function getMissingLinkIndex(chain: ReasoningChain) {
  if (chain.templateId === "resources-industry") {
    return Math.min(1, chain.links.length - 1);
  }

  return Math.min(1, chain.links.length - 1);
}

function formatChainLabel(chain: ReasoningChain) {
  return chain.links.map((link) => link.label).join(" -> ");
}

function collectFeatureText(feature: PhysicalGeographyFeatureKnowledge) {
  return [
    feature.name,
    ...feature.aliases,
    feature.category,
    feature.locationSummary,
    ...feature.examKeywords,
  ].join(" ");
}

function collectProvinceText(province: GeographyRegionKnowledge) {
  return [
    province.name,
    province.capital,
    ...province.terrain,
    ...province.rivers,
    ...province.industries,
    ...province.landmarks,
    ...province.examKeywords,
  ].join(" ");
}

function includesAnyText(text: string, needles: string[]) {
  return needles.some((needle) => text.includes(needle));
}

function takeUniqueStrings(values: Array<string | undefined>, count: number) {
  const seen = new Set<string>();
  const output: string[] = [];

  for (const value of values) {
    if (!value || seen.has(value)) {
      continue;
    }

    seen.add(value);
    output.push(value);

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

function dedupeChainsById(chains: ReasoningChain[]) {
  const seen = new Set<string>();
  const output: ReasoningChain[] = [];

  for (const chain of chains) {
    if (seen.has(chain.id)) {
      continue;
    }

    seen.add(chain.id);
    output.push(chain);
  }

  return output;
}

function isPresent<TValue>(value: TValue | null | undefined): value is TValue {
  return value !== null && value !== undefined;
}
