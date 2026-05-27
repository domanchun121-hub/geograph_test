import type {
  ChinaGeographicRegion,
  GeographyKnowledgeSet,
  GeographyRegionCategory,
  GeographyRegionKnowledge,
  NeighborRef,
  NeighborRelation,
  TrainingDifficulty,
} from "./types";

export const CHINA_PROVINCE_GEOMETRY_DATASET_ID = "china-provinces-svg-v1";

const SOURCE_FILE = "src/data/provinces.ts";

type RegionInput = Omit<GeographyRegionKnowledge, "geometryRef">;

function region(input: RegionInput): GeographyRegionKnowledge {
  return {
    ...input,
    geometryRef: {
      datasetId: CHINA_PROVINCE_GEOMETRY_DATASET_ID,
      featureId: input.id,
      sourceFile: SOURCE_FILE,
      sourceType: "svg-path",
      note: "References existing SVG path geometry only; knowledge metadata does not embed map paths.",
    },
  };
}

function internal(id: string, name: string, relation: NeighborRelation = "land"): NeighborRef {
  return {
    id,
    name,
    kind: "provincial-level-region",
    relation,
  };
}

function country(name: string): NeighborRef {
  return {
    name,
    kind: "country",
    relation: "land",
  };
}

function sea(name: string): NeighborRef {
  return {
    name,
    kind: "sea",
    relation: "water",
  };
}

function strait(name: string): NeighborRef {
  return {
    name,
    kind: "strait",
    relation: "water",
  };
}

function base(
  id: string,
  name: string,
  category: GeographyRegionCategory,
  macroRegion: ChinaGeographicRegion,
  capital: string,
  abbreviation: string[],
  difficulty: TrainingDifficulty,
): Pick<GeographyRegionKnowledge, "id" | "name" | "category" | "region" | "capital" | "abbreviation" | "difficulty"> {
  return {
    id,
    name,
    category,
    region: macroRegion,
    capital,
    abbreviation,
    difficulty,
  };
}

export const CHINA_PROVINCIAL_REGION_KNOWLEDGE: GeographyKnowledgeSet = {
  id: "china-provincial-region-knowledge",
  name: "中国省级行政区知识元数据",
  scope: "china-provincial-level",
  geometryDatasetId: CHINA_PROVINCE_GEOMETRY_DATASET_ID,
  regions: [
    region({
      ...base("xinjiang", "新疆", "autonomous-region", "northwest", "乌鲁木齐", ["新"], 2),
      neighbors: [
        internal("xizang", "西藏"),
        internal("qinghai", "青海"),
        internal("gansu", "甘肃"),
        country("蒙古"),
        country("哈萨克斯坦"),
        country("吉尔吉斯斯坦"),
        country("塔吉克斯坦"),
        country("阿富汗"),
        country("巴基斯坦"),
      ],
      terrain: ["塔里木盆地", "准噶尔盆地", "天山", "昆仑山"],
      rivers: ["塔里木河", "额尔齐斯河", "伊犁河"],
      industries: ["棉花", "石油天然气", "瓜果", "畜牧业"],
      landmarks: ["天山天池", "喀纳斯", "塔克拉玛干沙漠"],
      examKeywords: ["三山夹两盆", "我国面积最大省级行政区", "温带大陆性气候", "绿洲农业"],
      commonConfusions: [
        {
          withId: "xizang",
          withName: "西藏",
          reason: "两者都位于西部且面积大。",
          tip: "新疆关键词是天山、盆地、绿洲；西藏关键词是青藏高原和拉萨。",
        },
      ],
    }),
    region({
      ...base("xizang", "西藏", "autonomous-region", "southwest", "拉萨", ["藏"], 2),
      neighbors: [
        internal("xinjiang", "新疆"),
        internal("qinghai", "青海"),
        internal("sichuan", "四川"),
        internal("yunnan", "云南"),
        country("印度"),
        country("尼泊尔"),
        country("不丹"),
      ],
      terrain: ["青藏高原", "喜马拉雅山", "冈底斯山", "雅鲁藏布江谷地"],
      rivers: ["雅鲁藏布江", "怒江", "澜沧江"],
      industries: ["高原畜牧业", "青稞", "旅游业", "清洁能源"],
      landmarks: ["布达拉宫", "珠穆朗玛峰", "纳木错"],
      examKeywords: ["世界屋脊", "青藏高原", "拉萨", "高寒气候"],
      commonConfusions: [
        {
          withId: "qinghai",
          withName: "青海",
          reason: "都在青藏高原范围内。",
          tip: "西藏首府拉萨；青海省会西宁。",
        },
      ],
    }),
    region({
      ...base("qinghai", "青海", "province", "northwest", "西宁", ["青"], 3),
      neighbors: [
        internal("xinjiang", "新疆"),
        internal("xizang", "西藏"),
        internal("gansu", "甘肃"),
        internal("sichuan", "四川"),
      ],
      terrain: ["青藏高原", "柴达木盆地", "祁连山"],
      rivers: ["黄河", "长江", "澜沧江"],
      industries: ["盐湖化工", "畜牧业", "清洁能源", "有色金属"],
      landmarks: ["青海湖", "三江源", "塔尔寺"],
      examKeywords: ["三江源", "青海湖", "柴达木盆地", "高原牧区"],
      commonConfusions: [
        {
          withId: "gansu",
          withName: "甘肃",
          reason: "位置相邻且都在西北。",
          tip: "青海看青海湖和三江源；甘肃看河西走廊。",
        },
      ],
    }),
    region({
      ...base("gansu", "甘肃", "province", "northwest", "兰州", ["甘", "陇"], 3),
      neighbors: [
        internal("xinjiang", "新疆"),
        internal("qinghai", "青海"),
        internal("sichuan", "四川"),
        internal("shaanxi", "陕西"),
        internal("ningxia", "宁夏"),
        internal("neimenggu", "内蒙古"),
      ],
      terrain: ["河西走廊", "祁连山", "黄土高原", "陇南山地"],
      rivers: ["黄河", "渭河", "黑河"],
      industries: ["石油化工", "有色金属", "制种农业", "新能源"],
      landmarks: ["敦煌莫高窟", "嘉峪关", "张掖丹霞"],
      examKeywords: ["河西走廊", "丝绸之路", "兰州", "黄河穿城"],
      commonConfusions: [
        {
          withId: "shaanxi",
          withName: "陕西",
          reason: "简称都常出现两个版本。",
          tip: "甘肃简称甘或陇；陕西简称陕或秦。",
        },
      ],
    }),
    region({
      ...base("ningxia", "宁夏", "autonomous-region", "northwest", "银川", ["宁"], 4),
      neighbors: [
        internal("gansu", "甘肃"),
        internal("shaanxi", "陕西"),
        internal("neimenggu", "内蒙古"),
      ],
      terrain: ["宁夏平原", "贺兰山", "黄土高原边缘"],
      rivers: ["黄河"],
      industries: ["灌溉农业", "枸杞", "煤化工", "葡萄酒"],
      landmarks: ["沙坡头", "西夏王陵", "贺兰山岩画"],
      examKeywords: ["塞上江南", "黄河灌溉", "银川平原", "回族自治区"],
      commonConfusions: [
        {
          withId: "neimenggu",
          withName: "内蒙古",
          reason: "宁夏北部和内蒙古相邻，均有干旱半干旱景观。",
          tip: "宁夏面积较小，核心记银川和黄河灌溉。",
        },
      ],
    }),
    region({
      ...base("neimenggu", "内蒙古", "autonomous-region", "north", "呼和浩特", ["内蒙古"], 2),
      neighbors: [
        internal("heilongjiang", "黑龙江"),
        internal("jilin", "吉林"),
        internal("liaoning", "辽宁"),
        internal("hebei", "河北"),
        internal("shanxi", "山西"),
        internal("shaanxi", "陕西"),
        internal("ningxia", "宁夏"),
        internal("gansu", "甘肃"),
        country("蒙古"),
        country("俄罗斯"),
      ],
      terrain: ["内蒙古高原", "大兴安岭", "阴山", "草原"],
      rivers: ["黄河", "额尔古纳河", "西辽河"],
      industries: ["畜牧业", "煤炭", "稀土", "风电"],
      landmarks: ["呼伦贝尔草原", "响沙湾", "成吉思汗陵"],
      examKeywords: ["东西跨度大", "草原牧区", "呼和浩特", "稀土资源"],
      commonConfusions: [
        {
          withId: "ningxia",
          withName: "宁夏",
          reason: "同为自治区且都与黄河有关。",
          tip: "内蒙古地域狭长，跨东北、华北、西北边缘。",
        },
      ],
    }),
    region({
      ...base("heilongjiang", "黑龙江", "province", "northeast", "哈尔滨", ["黑"], 2),
      neighbors: [internal("jilin", "吉林"), internal("neimenggu", "内蒙古"), country("俄罗斯")],
      terrain: ["松嫩平原", "三江平原", "大兴安岭", "小兴安岭"],
      rivers: ["黑龙江", "松花江", "乌苏里江"],
      industries: ["商品粮基地", "石油", "林业", "冰雪旅游"],
      landmarks: ["哈尔滨冰雪大世界", "五大连池", "北极村"],
      examKeywords: ["我国最北端", "黑土地", "三江平原", "大庆油田"],
      commonConfusions: [
        {
          withId: "jilin",
          withName: "吉林",
          reason: "都属于东北三省。",
          tip: "黑龙江在最北，简称黑，省会哈尔滨。",
        },
      ],
    }),
    region({
      ...base("jilin", "吉林", "province", "northeast", "长春", ["吉"], 3),
      neighbors: [
        internal("heilongjiang", "黑龙江"),
        internal("liaoning", "辽宁"),
        internal("neimenggu", "内蒙古"),
        country("朝鲜"),
      ],
      terrain: ["东北平原", "长白山地"],
      rivers: ["松花江", "图们江", "鸭绿江"],
      industries: ["汽车制造", "商品粮", "医药", "冰雪旅游"],
      landmarks: ["长白山天池", "伪满皇宫博物院", "净月潭"],
      examKeywords: ["东北三省中部", "长春汽车工业", "长白山"],
      commonConfusions: [
        {
          withId: "liaoning",
          withName: "辽宁",
          reason: "都在东北且省会常混。",
          tip: "吉林省会长春；辽宁省会沈阳。",
        },
      ],
    }),
    region({
      ...base("liaoning", "辽宁", "province", "northeast", "沈阳", ["辽"], 2),
      neighbors: [
        internal("jilin", "吉林"),
        internal("neimenggu", "内蒙古"),
        internal("hebei", "河北"),
        country("朝鲜"),
        sea("渤海"),
        sea("黄海"),
      ],
      terrain: ["辽河平原", "辽东丘陵", "辽西丘陵"],
      rivers: ["辽河", "鸭绿江"],
      industries: ["装备制造", "钢铁", "石化", "港口经济"],
      landmarks: ["沈阳故宫", "大连港", "鸭绿江断桥"],
      examKeywords: ["东北老工业基地", "辽东半岛", "沈阳", "大连"],
      commonConfusions: [
        {
          withId: "shandong",
          withName: "山东",
          reason: "辽东半岛与山东半岛隔海相望。",
          tip: "辽宁在东北，山东在华东。",
        },
      ],
    }),
    region({
      ...base("beijing", "北京", "municipality", "north", "北京", ["京"], 1),
      neighbors: [internal("hebei", "河北"), internal("tianjin", "天津")],
      terrain: ["华北平原北缘", "燕山", "太行山余脉"],
      rivers: ["永定河", "潮白河"],
      industries: ["政治文化中心", "科技创新", "服务业", "文旅"],
      landmarks: ["故宫", "天安门", "长城"],
      examKeywords: ["首都", "直辖市", "京津冀", "全国政治文化中心"],
      commonConfusions: [
        {
          withId: "tianjin",
          withName: "天津",
          reason: "两个直辖市距离近且都被河北环绕或相邻。",
          tip: "北京是首都，简称京；天津是港口直辖市，简称津。",
        },
      ],
    }),
    region({
      ...base("tianjin", "天津", "municipality", "north", "天津", ["津"], 2),
      neighbors: [internal("beijing", "北京"), internal("hebei", "河北"), sea("渤海")],
      terrain: ["华北平原", "海河平原", "滨海低地"],
      rivers: ["海河"],
      industries: ["港口物流", "装备制造", "化工", "金融服务"],
      landmarks: ["天津港", "古文化街", "五大道"],
      examKeywords: ["直辖市", "环渤海", "天津港", "京津冀"],
      commonConfusions: [
        {
          withId: "beijing",
          withName: "北京",
          reason: "京津常一起考查。",
          tip: "天津临渤海，北京不临海。",
        },
      ],
    }),
    region({
      ...base("hebei", "河北", "province", "north", "石家庄", ["冀"], 2),
      neighbors: [
        internal("beijing", "北京"),
        internal("tianjin", "天津"),
        internal("liaoning", "辽宁"),
        internal("neimenggu", "内蒙古"),
        internal("shanxi", "山西"),
        internal("henan", "河南"),
        internal("shandong", "山东"),
        sea("渤海"),
      ],
      terrain: ["华北平原", "太行山", "燕山", "坝上高原"],
      rivers: ["海河", "滦河"],
      industries: ["钢铁", "装备制造", "小麦玉米", "港口物流"],
      landmarks: ["承德避暑山庄", "山海关", "西柏坡"],
      examKeywords: ["环抱京津", "华北平原", "太行山东麓", "冀"],
      commonConfusions: [
        {
          withId: "henan",
          withName: "河南",
          reason: "名称都与黄河方位有关。",
          tip: "河北省会石家庄，河南省会郑州。",
        },
      ],
    }),
    region({
      ...base("shanxi", "山西", "province", "north", "太原", ["晋"], 2),
      neighbors: [
        internal("neimenggu", "内蒙古"),
        internal("hebei", "河北"),
        internal("henan", "河南"),
        internal("shaanxi", "陕西"),
      ],
      terrain: ["黄土高原", "太行山", "吕梁山", "汾河谷地"],
      rivers: ["黄河", "汾河"],
      industries: ["煤炭", "焦化", "装备制造", "能源"],
      landmarks: ["平遥古城", "云冈石窟", "五台山"],
      examKeywords: ["煤炭大省", "黄土高原", "太行山以西", "晋"],
      commonConfusions: [
        {
          withId: "shaanxi",
          withName: "陕西",
          reason: "山西和陕西读音相近，且隔黄河相望。",
          tip: "山西简称晋，省会太原；陕西简称陕或秦，省会西安。",
        },
      ],
    }),
    region({
      ...base("shaanxi", "陕西", "province", "northwest", "西安", ["陕", "秦"], 2),
      neighbors: [
        internal("neimenggu", "内蒙古"),
        internal("shanxi", "山西"),
        internal("henan", "河南"),
        internal("hubei", "湖北"),
        internal("chongqing", "重庆"),
        internal("sichuan", "四川"),
        internal("gansu", "甘肃"),
        internal("ningxia", "宁夏"),
      ],
      terrain: ["黄土高原", "关中平原", "秦岭"],
      rivers: ["黄河", "渭河", "汉江"],
      industries: ["能源化工", "装备制造", "航空航天", "苹果"],
      landmarks: ["秦始皇兵马俑", "华山", "大雁塔"],
      examKeywords: ["秦岭-淮河线", "关中平原", "西安", "陕或秦"],
      commonConfusions: [
        {
          withId: "shanxi",
          withName: "山西",
          reason: "中文名和拼音易混。",
          tip: "陕西多一个字形部件，英文常写 Shaanxi；山西写 Shanxi。",
        },
      ],
    }),
    region({
      ...base("shandong", "山东", "province", "east", "济南", ["鲁"], 1),
      neighbors: [
        internal("hebei", "河北"),
        internal("henan", "河南"),
        internal("anhui", "安徽"),
        internal("jiangsu", "江苏"),
        sea("渤海"),
        sea("黄海"),
      ],
      terrain: ["山东丘陵", "华北平原", "山东半岛"],
      rivers: ["黄河", "大运河"],
      industries: ["农业", "海洋经济", "石化", "家电制造"],
      landmarks: ["泰山", "曲阜孔庙", "青岛栈桥"],
      examKeywords: ["山东半岛", "黄河入海", "鲁", "泰山"],
      commonConfusions: [
        {
          withId: "shanxi",
          withName: "山西",
          reason: "名称都含山，但方位不同。",
          tip: "山东在太行山以东，简称鲁；山西在太行山以西，简称晋。",
        },
      ],
    }),
    region({
      ...base("henan", "河南", "province", "central", "郑州", ["豫"], 1),
      neighbors: [
        internal("hebei", "河北"),
        internal("shanxi", "山西"),
        internal("shaanxi", "陕西"),
        internal("hubei", "湖北"),
        internal("anhui", "安徽"),
        internal("shandong", "山东"),
      ],
      terrain: ["华北平原", "黄淮平原", "伏牛山"],
      rivers: ["黄河", "淮河"],
      industries: ["小麦", "食品加工", "交通物流", "装备制造"],
      landmarks: ["少林寺", "龙门石窟", "殷墟"],
      examKeywords: ["中原", "郑州交通枢纽", "豫", "黄河中下游"],
      commonConfusions: [
        {
          withId: "hebei",
          withName: "河北",
          reason: "都以黄河方位命名。",
          tip: "河南省会郑州，简称豫；河北省会石家庄，简称冀。",
        },
      ],
    }),
    region({
      ...base("jiangsu", "江苏", "province", "east", "南京", ["苏"], 1),
      neighbors: [
        internal("shandong", "山东"),
        internal("anhui", "安徽"),
        internal("zhejiang", "浙江"),
        internal("shanghai", "上海"),
        sea("黄海"),
      ],
      terrain: ["长江三角洲", "江淮平原", "太湖平原"],
      rivers: ["长江", "淮河", "京杭大运河"],
      industries: ["制造业", "电子信息", "外向型经济", "稻麦农业"],
      landmarks: ["苏州园林", "南京中山陵", "太湖"],
      examKeywords: ["长江三角洲", "南京", "苏南苏北", "京杭大运河"],
      commonConfusions: [
        {
          withId: "zhejiang",
          withName: "浙江",
          reason: "两者同属长三角，经济发达。",
          tip: "江苏省会南京；浙江省会杭州。",
        },
      ],
    }),
    region({
      ...base("shanghai", "上海", "municipality", "east", "上海", ["沪", "申"], 1),
      neighbors: [internal("jiangsu", "江苏"), internal("zhejiang", "浙江"), sea("东海")],
      terrain: ["长江三角洲", "冲积平原", "滨海低地"],
      rivers: ["长江", "黄浦江"],
      industries: ["金融", "航运", "高端制造", "服务业"],
      landmarks: ["外滩", "陆家嘴", "上海港"],
      examKeywords: ["直辖市", "长江入海口", "沪", "国际航运中心"],
      commonConfusions: [
        {
          withId: "jiangsu",
          withName: "江苏",
          reason: "上海嵌在江浙交界附近。",
          tip: "上海是直辖市，省级行政中心也是上海。",
        },
      ],
    }),
    region({
      ...base("anhui", "安徽", "province", "east", "合肥", ["皖"], 2),
      neighbors: [
        internal("shandong", "山东"),
        internal("henan", "河南"),
        internal("hubei", "湖北"),
        internal("jiangxi", "江西"),
        internal("zhejiang", "浙江"),
        internal("jiangsu", "江苏"),
      ],
      terrain: ["淮北平原", "江淮丘陵", "皖南山地"],
      rivers: ["长江", "淮河", "新安江"],
      industries: ["家电制造", "汽车", "农业", "新材料"],
      landmarks: ["黄山", "九华山", "宏村"],
      examKeywords: ["皖", "长江淮河穿过", "合肥", "黄山"],
      commonConfusions: [
        {
          withId: "jiangxi",
          withName: "江西",
          reason: "都在长江中下游附近，简称不常见。",
          tip: "安徽简称皖，江西简称赣。",
        },
      ],
    }),
    region({
      ...base("hubei", "湖北", "province", "central", "武汉", ["鄂"], 1),
      neighbors: [
        internal("henan", "河南"),
        internal("shaanxi", "陕西"),
        internal("chongqing", "重庆"),
        internal("hunan", "湖南"),
        internal("jiangxi", "江西"),
        internal("anhui", "安徽"),
      ],
      terrain: ["江汉平原", "鄂西山地", "大别山"],
      rivers: ["长江", "汉江"],
      industries: ["汽车", "光电子", "钢铁", "水产农业"],
      landmarks: ["黄鹤楼", "三峡大坝", "武当山"],
      examKeywords: ["武汉", "长江汉江交汇", "江汉平原", "鄂"],
      commonConfusions: [
        {
          withId: "hunan",
          withName: "湖南",
          reason: "湖北、湖南以洞庭湖方位命名。",
          tip: "湖北在洞庭湖以北，省会武汉；湖南省会长沙。",
        },
      ],
    }),
    region({
      ...base("chongqing", "重庆", "municipality", "southwest", "重庆", ["渝"], 2),
      neighbors: [
        internal("shaanxi", "陕西"),
        internal("hubei", "湖北"),
        internal("hunan", "湖南"),
        internal("guizhou", "贵州"),
        internal("sichuan", "四川"),
      ],
      terrain: ["四川盆地东部", "山地丘陵", "长江三峡库区"],
      rivers: ["长江", "嘉陵江", "乌江"],
      industries: ["汽车摩托车", "电子信息", "港口物流", "火锅文旅"],
      landmarks: ["洪崖洞", "解放碑", "长江三峡"],
      examKeywords: ["直辖市", "山城", "长江上游", "渝"],
      commonConfusions: [
        {
          withId: "sichuan",
          withName: "四川",
          reason: "重庆曾与四川联系紧密，地理上相邻。",
          tip: "重庆是直辖市，四川省会成都。",
        },
      ],
    }),
    region({
      ...base("sichuan", "四川", "province", "southwest", "成都", ["川", "蜀"], 1),
      neighbors: [
        internal("qinghai", "青海"),
        internal("gansu", "甘肃"),
        internal("shaanxi", "陕西"),
        internal("chongqing", "重庆"),
        internal("guizhou", "贵州"),
        internal("yunnan", "云南"),
        internal("xizang", "西藏"),
      ],
      terrain: ["四川盆地", "川西高原", "横断山脉", "成都平原"],
      rivers: ["长江", "岷江", "嘉陵江", "大渡河"],
      industries: ["电子信息", "水电", "农业", "白酒"],
      landmarks: ["九寨沟", "都江堰", "峨眉山"],
      examKeywords: ["天府之国", "四川盆地", "成都", "川或蜀"],
      commonConfusions: [
        {
          withId: "chongqing",
          withName: "重庆",
          reason: "四川盆地内部城市和行政区易混。",
          tip: "成都在四川，重庆是直辖市。",
        },
      ],
    }),
    region({
      ...base("guizhou", "贵州", "province", "southwest", "贵阳", ["贵", "黔"], 3),
      neighbors: [
        internal("chongqing", "重庆"),
        internal("hunan", "湖南"),
        internal("guangxi", "广西"),
        internal("yunnan", "云南"),
        internal("sichuan", "四川"),
      ],
      terrain: ["云贵高原", "喀斯特地貌", "山地丘陵"],
      rivers: ["乌江", "北盘江", "赤水河"],
      industries: ["白酒", "大数据", "旅游", "能源"],
      landmarks: ["黄果树瀑布", "梵净山", "遵义会议会址"],
      examKeywords: ["喀斯特", "贵阳", "黔", "地无三尺平"],
      commonConfusions: [
        {
          withId: "yunnan",
          withName: "云南",
          reason: "同处云贵高原。",
          tip: "贵州省会贵阳，云南省会昆明。",
        },
      ],
    }),
    region({
      ...base("hunan", "湖南", "province", "central", "长沙", ["湘"], 1),
      neighbors: [
        internal("hubei", "湖北"),
        internal("jiangxi", "江西"),
        internal("guangdong", "广东"),
        internal("guangxi", "广西"),
        internal("guizhou", "贵州"),
        internal("chongqing", "重庆"),
      ],
      terrain: ["洞庭湖平原", "湘中丘陵", "南岭山地"],
      rivers: ["湘江", "资水", "沅江", "澧水"],
      industries: ["工程机械", "水稻", "有色金属", "文旅传媒"],
      landmarks: ["张家界", "岳阳楼", "岳麓山"],
      examKeywords: ["洞庭湖以南", "长沙", "湘", "鱼米之乡"],
      commonConfusions: [
        {
          withId: "hubei",
          withName: "湖北",
          reason: "名称成对出现。",
          tip: "湖南简称湘，湖北简称鄂。",
        },
      ],
    }),
    region({
      ...base("jiangxi", "江西", "province", "east", "南昌", ["赣"], 2),
      neighbors: [
        internal("anhui", "安徽"),
        internal("hubei", "湖北"),
        internal("hunan", "湖南"),
        internal("guangdong", "广东"),
        internal("fujian", "福建"),
        internal("zhejiang", "浙江"),
      ],
      terrain: ["鄱阳湖平原", "赣南山地", "罗霄山脉"],
      rivers: ["赣江", "抚河", "信江"],
      industries: ["有色金属", "陶瓷", "水稻", "电子信息"],
      landmarks: ["庐山", "井冈山", "景德镇"],
      examKeywords: ["鄱阳湖", "赣江", "南昌", "赣"],
      commonConfusions: [
        {
          withId: "jiangsu",
          withName: "江苏",
          reason: "名称都以江开头。",
          tip: "江西简称赣，江苏简称苏。",
        },
      ],
    }),
    region({
      ...base("zhejiang", "浙江", "province", "east", "杭州", ["浙"], 1),
      neighbors: [
        internal("shanghai", "上海"),
        internal("jiangsu", "江苏"),
        internal("anhui", "安徽"),
        internal("jiangxi", "江西"),
        internal("fujian", "福建"),
        sea("东海"),
      ],
      terrain: ["浙北平原", "东南丘陵", "沿海岛屿"],
      rivers: ["钱塘江", "瓯江"],
      industries: ["民营经济", "数字经济", "轻工业", "港口经济"],
      landmarks: ["西湖", "普陀山", "乌镇"],
      examKeywords: ["长江三角洲", "杭州", "钱塘江", "浙"],
      commonConfusions: [
        {
          withId: "jiangsu",
          withName: "江苏",
          reason: "同属长三角。",
          tip: "浙江在江苏以南，省会杭州。",
        },
      ],
    }),
    region({
      ...base("fujian", "福建", "province", "east", "福州", ["闽"], 2),
      neighbors: [
        internal("zhejiang", "浙江"),
        internal("jiangxi", "江西"),
        internal("guangdong", "广东"),
        strait("台湾海峡"),
      ],
      terrain: ["武夷山", "东南丘陵", "沿海山地"],
      rivers: ["闽江", "九龙江"],
      industries: ["海洋经济", "电子信息", "茶叶", "侨乡经济"],
      landmarks: ["武夷山", "鼓浪屿", "土楼"],
      examKeywords: ["闽", "台湾海峡西岸", "武夷山", "福州"],
      commonConfusions: [
        {
          withId: "taiwan",
          withName: "台湾",
          reason: "福建与台湾隔台湾海峡相望。",
          tip: "福建在大陆东南沿海，台湾是岛屿省级行政区。",
        },
      ],
    }),
    region({
      ...base("taiwan", "台湾", "province", "east", "台北", ["台"], 2),
      neighbors: [strait("台湾海峡"), internal("fujian", "福建", "water"), sea("东海"), sea("南海")],
      terrain: ["台湾山脉", "西部平原", "沿海丘陵"],
      rivers: ["浊水溪", "淡水河", "高屏溪"],
      industries: ["电子信息", "半导体", "水果", "海洋渔业"],
      landmarks: ["日月潭", "阿里山", "台北101"],
      examKeywords: ["祖国宝岛", "台湾海峡", "北回归线穿过", "台"],
      commonConfusions: [
        {
          withId: "hainan",
          withName: "海南",
          reason: "两者都是重要岛屿省级区域。",
          tip: "台湾在东南海域，海南在南海北部。",
        },
      ],
    }),
    region({
      ...base("guangxi", "广西", "autonomous-region", "south", "南宁", ["桂"], 2),
      neighbors: [
        internal("yunnan", "云南"),
        internal("guizhou", "贵州"),
        internal("hunan", "湖南"),
        internal("guangdong", "广东"),
        country("越南"),
        sea("北部湾"),
      ],
      terrain: ["云贵高原边缘", "喀斯特地貌", "两广丘陵"],
      rivers: ["西江", "漓江", "红水河"],
      industries: ["有色金属", "甘蔗", "旅游", "边境贸易"],
      landmarks: ["桂林山水", "德天瀑布", "北海银滩"],
      examKeywords: ["壮族自治区", "桂林山水", "北部湾", "桂"],
      commonConfusions: [
        {
          withId: "guangdong",
          withName: "广东",
          reason: "两广相邻，名称相近。",
          tip: "广西简称桂，省会南宁；广东简称粤，省会广州。",
        },
      ],
    }),
    region({
      ...base("guangdong", "广东", "province", "south", "广州", ["粤"], 1),
      neighbors: [
        internal("fujian", "福建"),
        internal("jiangxi", "江西"),
        internal("hunan", "湖南"),
        internal("guangxi", "广西"),
        internal("hongkong", "香港"),
        internal("macao", "澳门"),
        sea("南海"),
        internal("hainan", "海南", "water"),
      ],
      terrain: ["珠江三角洲", "南岭", "沿海丘陵"],
      rivers: ["珠江", "韩江", "东江"],
      industries: ["制造业", "外贸", "电子信息", "港口经济"],
      landmarks: ["广州塔", "珠江三角洲", "丹霞山"],
      examKeywords: ["珠江三角洲", "改革开放前沿", "粤", "广州深圳"],
      commonConfusions: [
        {
          withId: "guangxi",
          withName: "广西",
          reason: "两广名称相近。",
          tip: "广东临港澳，简称粤；广西是自治区，简称桂。",
        },
      ],
    }),
    region({
      ...base("yunnan", "云南", "province", "southwest", "昆明", ["云", "滇"], 2),
      neighbors: [
        internal("xizang", "西藏"),
        internal("sichuan", "四川"),
        internal("guizhou", "贵州"),
        internal("guangxi", "广西"),
        country("缅甸"),
        country("老挝"),
        country("越南"),
      ],
      terrain: ["云贵高原", "横断山脉", "滇池盆地"],
      rivers: ["澜沧江", "怒江", "红河", "金沙江"],
      industries: ["旅游", "花卉", "烟草", "水电"],
      landmarks: ["石林", "丽江古城", "西双版纳"],
      examKeywords: ["民族种类多", "昆明春城", "云或滇", "西南边疆"],
      commonConfusions: [
        {
          withId: "guizhou",
          withName: "贵州",
          reason: "同处云贵高原。",
          tip: "云南更靠西南边境，省会昆明。",
        },
      ],
    }),
    region({
      ...base("hainan", "海南", "province", "south", "海口", ["琼"], 2),
      neighbors: [internal("guangdong", "广东", "water"), sea("南海"), sea("北部湾")],
      terrain: ["海南岛", "中部山地", "沿海平原"],
      rivers: ["南渡江", "万泉河", "昌化江"],
      industries: ["热带农业", "旅游", "自由贸易港", "海洋经济"],
      landmarks: ["三亚", "天涯海角", "五指山"],
      examKeywords: ["我国最南端省份", "热带岛屿", "琼", "自由贸易港"],
      commonConfusions: [
        {
          withId: "taiwan",
          withName: "台湾",
          reason: "两者都是岛屿省级区域。",
          tip: "海南简称琼，省会海口；台湾简称台，省会台北。",
        },
      ],
    }),
    region({
      ...base("hongkong", "香港", "special-administrative-region", "south", "香港", ["港"], 2),
      neighbors: [internal("guangdong", "广东"), internal("macao", "澳门", "nearby"), sea("南海")],
      terrain: ["珠江口东侧", "山地丘陵", "天然深水港"],
      rivers: ["深圳河"],
      industries: ["金融", "航运", "贸易", "旅游"],
      landmarks: ["维多利亚港", "太平山", "香港国际机场"],
      examKeywords: ["特别行政区", "港", "珠江口东侧", "国际金融中心"],
      commonConfusions: [
        {
          withId: "macao",
          withName: "澳门",
          reason: "港澳常一起考查。",
          tip: "香港在珠江口东侧，澳门在珠江口西侧。",
        },
      ],
    }),
    region({
      ...base("macao", "澳门", "special-administrative-region", "south", "澳门", ["澳"], 3),
      neighbors: [internal("guangdong", "广东"), internal("hongkong", "香港", "nearby"), sea("南海")],
      terrain: ["珠江口西侧", "澳门半岛", "低丘填海地"],
      rivers: ["珠江口水系"],
      industries: ["旅游休闲", "会展", "金融服务", "文化产业"],
      landmarks: ["大三巴牌坊", "澳门塔", "妈阁庙"],
      examKeywords: ["特别行政区", "澳", "珠江口西侧", "面积小"],
      commonConfusions: [
        {
          withId: "hongkong",
          withName: "香港",
          reason: "都位于珠江口附近且同为特别行政区。",
          tip: "澳门简称澳，香港简称港。",
        },
      ],
    }),
  ],
};
