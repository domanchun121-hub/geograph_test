import type { QuestionType } from "../training";

export type Feedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

export type Mistake = {
  regionId: string;
  regionName: string;
  droppedOn: string;
};

export type PracticeState = {
  completedIds: string[];
  mistakes: Mistake[];
  feedback: Feedback;
};

export type MapRegionVector = {
  id: string;
  name: string;
  paths: string[];
  label: {
    x: number;
    y: number;
  };
};

export type MapVectorData = {
  viewBoxWidth: number;
  viewBoxHeight: number;
  decorationPaths: string[];
};

export type TrainingModeCopy = {
  eyebrow: string;
  title: string;
  scoreLabel: string;
  restartLabel: string;
  pendingPanelLabel: string;
  pendingPanelTitle: string;
  itemCountUnit: string;
  mapPanelLabel: string;
  mapTitle: string;
  mapSubtitle: string;
  mapToolsLabel: string;
  labelToggleLabel: string;
  showLabelsLabel: string;
  hideLabelsLabel: string;
  zoomLabel: string;
  zoomOutLabel: string;
  zoomInLabel: string;
  zoomResetLabel: string;
  legendLabel: string;
  pendingLegendLabel: string;
  correctLegendLabel: string;
  wrongLegendLabel: string;
  mapSvgLabel: string;
  feedbackPanelLabel: string;
  mistakeListTitle: string;
  mistakeCountUnit: string;
  emptyMistakeLabel: string;
  mistakeDroppedOnLabel: string;
  regionDropLabel: (region: MapRegionVector) => string;
  feedback: {
    initial: string;
    missingTarget: (region: MapRegionVector) => string;
    selected: (region: MapRegionVector) => string;
    noSelection: string;
    correct: (region: MapRegionVector) => string;
    finished: (completedCount: number, totalCount: number) => string;
    incorrect: (activeRegion: MapRegionVector, targetRegion: MapRegionVector) => string;
  };
};

export type TrainingMode = {
  id: string;
  storageKey: string;
  supportedQuestionTypes?: QuestionType[];
  map: MapVectorData;
  regions: MapRegionVector[];
  copy: TrainingModeCopy;
};
