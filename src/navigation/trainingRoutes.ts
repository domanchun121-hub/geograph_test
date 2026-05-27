export type AppMode =
  | "home"
  | "daily"
  | "levels"
  | "rescue"
  | "exam"
  | "puzzle"
  | "progress"
  | "locate"
  | "name"
  | "match"
  | "drag-drop";

export type TrainingRoute = {
  description: string;
  group: "daily" | "rescue" | "free";
  id: Exclude<AppMode, "home">;
  label: string;
};

export const TRAINING_ROUTES: TrainingRoute[] = [
  {
    description: "3 分钟混合题，优先抽薄弱项、到期复习和最近错题。",
    group: "daily",
    id: "daily",
    label: "今日挑战",
  },
  {
    description: "只处理最近错题和薄弱区域，适合短时间补漏洞。",
    group: "rescue",
    id: "rescue",
    label: "错题救援",
  },
  {
    description: "按东北、华北、西北等区域逐关练习。",
    group: "free",
    id: "levels",
    label: "分区闯关",
  },
  {
    description: "不显示省名和提示，模拟正式测验。",
    group: "free",
    id: "exam",
    label: "考试模式",
  },
  {
    description: "通过轮廓识别强化形状记忆。",
    group: "free",
    id: "puzzle",
    label: "轮廓拼图",
  },
  {
    description: "查看薄弱区域、复习状态和训练记录。",
    group: "free",
    id: "progress",
    label: "进度报告",
  },
  {
    description: "看名称点地图，建立位置记忆。",
    group: "free",
    id: "locate",
    label: "定位训练",
  },
  {
    description: "看地图高亮区域选择名称。",
    group: "free",
    id: "name",
    label: "识名训练",
  },
  {
    description: "练省会、简称和地理分区。",
    group: "free",
    id: "match",
    label: "配对训练",
  },
  {
    description: "拖拽标签到地图，适合完整复盘。",
    group: "free",
    id: "drag-drop",
    label: "拖拽填图",
  },
];

export function getTrainingRoute(mode: AppMode) {
  return TRAINING_ROUTES.find((route) => route.id === mode);
}
