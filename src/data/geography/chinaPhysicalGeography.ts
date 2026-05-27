import type {
  ChinaGeographicRegion,
  ChinaTerrainFeatureCategory,
  CommonConfusion,
  PhysicalGeographyFeatureKnowledge,
  PhysicalGeographyKnowledgeSet,
  TrainingDifficulty,
} from "./types";

export const CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE_ID = "china-physical-geography-v1";

type PhysicalFeatureInput = Omit<PhysicalGeographyFeatureKnowledge, "commonConfusions"> & {
  commonConfusions?: CommonConfusion[];
};

function physicalFeature(input: PhysicalFeatureInput): PhysicalGeographyFeatureKnowledge {
  return {
    ...input,
    commonConfusions: input.commonConfusions ?? [],
  };
}

function terrain(
  id: string,
  name: string,
  category: ChinaTerrainFeatureCategory,
  regions: ChinaGeographicRegion[],
  locationSummary: string,
  relatedProvinceIds: string[],
  examKeywords: string[],
  difficulty: TrainingDifficulty,
  commonConfusions?: CommonConfusion[],
) {
  return physicalFeature({
    id,
    name,
    kind: "terrain-region",
    category,
    aliases: [],
    regions,
    locationSummary,
    relatedProvinceIds,
    relatedTerrainIds: [],
    relatedRiverIds: [],
    examKeywords,
    difficulty,
    commonConfusions,
  });
}

function river(
  id: string,
  name: string,
  regions: ChinaGeographicRegion[],
  locationSummary: string,
  relatedProvinceIds: string[],
  relatedTerrainIds: string[],
  aliases: string[],
  examKeywords: string[],
  difficulty: TrainingDifficulty,
  commonConfusions?: CommonConfusion[],
) {
  return physicalFeature({
    id,
    name,
    kind: "river",
    category: "river",
    aliases,
    regions,
    locationSummary,
    relatedProvinceIds,
    relatedTerrainIds,
    relatedRiverIds: [],
    examKeywords,
    difficulty,
    commonConfusions,
  });
}

export const CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE: PhysicalGeographyKnowledgeSet = {
  id: CHINA_PHYSICAL_GEOGRAPHY_KNOWLEDGE_ID,
  name: "中国物理地理识记内容包",
  scope: "china-physical-geography",
  features: [
    terrain("qinghai-tibet-plateau", "青藏高原", "plateau", ["southwest", "northwest"], "中国西南部和西部的高海拔高原区。", ["xizang", "qinghai", "sichuan", "xinjiang"], ["世界屋脊", "高寒气候", "大江大河发源地"], 2, [
      {
        withId: "yunnan-guizhou-plateau",
        withName: "云贵高原",
        reason: "都位于西部或西南部，名称中都带高原。",
        tip: "青藏高原关键词是高寒、雪山、三江源；云贵高原关键词是喀斯特和地表崎岖。",
      },
    ]),
    terrain("inner-mongolia-plateau", "内蒙古高原", "plateau", ["north"], "中国北部地势较平坦的高原区。", ["neimenggu", "gansu", "ningxia"], ["草原", "风力作用", "温带大陆性气候"], 3),
    terrain("loess-plateau", "黄土高原", "plateau", ["north", "northwest"], "黄河中游附近的黄土覆盖高原。", ["shanxi", "shaanxi", "gansu", "ningxia"], ["水土流失", "千沟万壑", "黄河中游"], 2, [
      {
        withId: "north-china-plain",
        withName: "华北平原",
        reason: "都与黄河流域和北方地区有关。",
        tip: "黄土高原看沟壑和水土流失；华北平原看平原农业和旱涝盐碱。",
      },
    ]),
    terrain("yunnan-guizhou-plateau", "云贵高原", "plateau", ["southwest"], "中国西南部石灰岩广布、地形崎岖的高原。", ["yunnan", "guizhou", "guangxi"], ["喀斯特地貌", "地表崎岖", "石灰岩"], 3),
    terrain("tarim-basin", "塔里木盆地", "basin", ["northwest"], "新疆南部、天山与昆仑山之间的内陆盆地。", ["xinjiang"], ["塔克拉玛干沙漠", "内流区", "绿洲农业"], 2, [
      {
        withId: "junggar-basin",
        withName: "准噶尔盆地",
        reason: "二者都位于新疆，且都是内陆盆地。",
        tip: "塔里木盆地在天山以南，准噶尔盆地在天山以北。",
      },
    ]),
    terrain("junggar-basin", "准噶尔盆地", "basin", ["northwest"], "新疆北部、天山以北的内陆盆地。", ["xinjiang"], ["天山以北", "温带大陆性气候", "边境通道"], 3),
    terrain("qaidam-basin", "柴达木盆地", "basin", ["northwest"], "青海西北部的高原盆地。", ["qinghai"], ["聚宝盆", "盐湖", "青藏高原内部盆地"], 3),
    terrain("sichuan-basin", "四川盆地", "basin", ["southwest"], "四川东部和重庆一带的湿润盆地。", ["sichuan", "chongqing"], ["紫色盆地", "成都平原", "亚热带湿润"], 2),
    terrain("northeast-plain", "东北平原", "plain", ["northeast"], "黑龙江、吉林、辽宁北部一带的大平原。", ["heilongjiang", "jilin", "liaoning"], ["黑土", "商品粮基地", "三江平原"], 2),
    terrain("north-china-plain", "华北平原", "plain", ["north", "east"], "黄河、海河、淮河冲积形成的北方平原。", ["beijing", "tianjin", "hebei", "henan", "shandong", "anhui", "jiangsu"], ["黄淮海平原", "冬小麦", "旱涝盐碱"], 2),
    terrain("middle-lower-yangtze-plain", "长江中下游平原", "plain", ["east", "central"], "长江中下游沿岸湖泊密布的平原。", ["hubei", "hunan", "jiangxi", "anhui", "jiangsu", "zhejiang", "shanghai"], ["鱼米之乡", "湖泊众多", "亚热带季风"], 2),
    terrain("southeast-hills", "东南丘陵", "hill", ["east", "south"], "江南和华南一带低山丘陵广布地区。", ["zhejiang", "fujian", "jiangxi", "hunan", "guangdong", "guangxi"], ["红壤", "茶叶", "低山丘陵"], 3),
    river("changjiang", "长江", ["southwest", "central", "east"], "发源于青藏高原，向东注入东海。", ["qinghai", "xizang", "sichuan", "yunnan", "chongqing", "hubei", "hunan", "jiangxi", "anhui", "jiangsu", "shanghai"], ["qinghai-tibet-plateau", "sichuan-basin", "middle-lower-yangtze-plain"], ["扬子江"], ["我国第一长河", "黄金水道", "三峡"], 1, [
      {
        withId: "huanghe",
        withName: "黄河",
        reason: "二者都是我国重要大河，且都发源于青藏高原附近。",
        tip: "长江注入东海，黄河注入渤海。",
      },
    ]),
    river("huanghe", "黄河", ["northwest", "north", "east"], "发源于青藏高原东北部，流经黄土高原后注入渤海。", ["qinghai", "sichuan", "gansu", "ningxia", "neimenggu", "shaanxi", "shanxi", "henan", "shandong"], ["qinghai-tibet-plateau", "loess-plateau", "north-china-plain"], [], ["我国第二长河", "含沙量大", "地上河"], 1),
    river("heilongjiang-river", "黑龙江", ["northeast"], "中国东北部边境河流。", ["heilongjiang", "neimenggu"], ["northeast-plain"], ["阿穆尔河"], ["东北边境", "高纬度河流", "结冰期长"], 3),
    river("zhujiang", "珠江", ["south"], "华南地区主要河流，注入南海。", ["yunnan", "guizhou", "guangxi", "guangdong"], ["yunnan-guizhou-plateau", "southeast-hills"], [], ["西江", "华南", "珠江三角洲"], 2),
    river("huaihe", "淮河", ["east", "central"], "秦岭-淮河一线的重要组成河流。", ["henan", "anhui", "jiangsu"], ["north-china-plain"], [], ["秦岭-淮河", "南北方分界", "洪涝"], 2),
    river("haihe", "海河", ["north"], "华北地区注入渤海的河流系统。", ["beijing", "tianjin", "hebei"], ["north-china-plain"], [], ["华北", "天津", "渤海"], 3),
    river("liaohe", "辽河", ["northeast"], "东北南部主要河流。", ["neimenggu", "jilin", "liaoning"], ["northeast-plain"], [], ["东北南部", "辽河平原"], 3),
    river("songhua-river", "松花江", ["northeast"], "东北地区流经黑龙江、吉林的重要河流。", ["jilin", "heilongjiang"], ["northeast-plain"], [], ["东北", "黑龙江支流", "结冰期长"], 3),
    river("yarlung-zangbo-river", "雅鲁藏布江", ["southwest"], "青藏高原南部大河，向东流经西藏南部。", ["xizang"], ["qinghai-tibet-plateau"], [], ["西藏", "大峡谷", "水能"], 3),
    river("tarim-river", "塔里木河", ["northwest"], "塔里木盆地中的我国最长内流河。", ["xinjiang"], ["tarim-basin"], [], ["最长内流河", "绿洲农业", "内流区"], 2),
  ],
};
