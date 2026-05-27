import { useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import { MapFocusToggle } from "./MapFocusToggle";
import { useMapAutoFocus } from "./useMapAutoFocus";
import {
  CHINA_GEOGRAPHIC_REGION_LABELS,
  CHINA_GEOGRAPHIC_REGION_ORDER,
  CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  type ChinaGeographicRegion,
  type GeographyRegionKnowledge,
} from "../data/geography";
import {
  evaluateAnswer,
  generateNameQuestion,
  getLatestMistakeQuestionType,
  getRescueItemIds,
  loadAndEnsureMasteryStore,
  recordAndSaveMasteryAnswer,
} from "../training";
import type { LocateQuestion, MatchQuestion, QuestionType } from "../training";
import type { MapRegionVector, TrainingMode } from "../types/training";

const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;
const MATCH_KINDS = ["capital", "abbreviation", "region"] as const;

type RescueFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

type RescueMatchKind = (typeof MATCH_KINDS)[number];
type RescueQuestionType = Extract<QuestionType, "locate" | "name" | "match">;

const RESCUE_QUESTION_TYPES = ["locate", "name", "match"] as const satisfies readonly RescueQuestionType[];

const QUESTION_TYPE_LABELS: Record<RescueQuestionType, string> = {
  locate: "定位",
  name: "识名",
  match: "配对",
};

function createLocateQuestion(region: MapRegionVector): LocateQuestion {
  return {
    id: `rescue-locate-${region.id}`,
    type: "locate",
    prompt: `点击地图上的 ${region.name}`,
    regionIds: [region.id],
    targetRegionId: region.id,
    targetName: region.name,
  };
}

function getRegionKnowledge(regionId: string) {
  return CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.find((region) => region.id === regionId);
}

function getRescueQuestionType(
  itemId: string,
  store: ReturnType<typeof loadAndEnsureMasteryStore>,
): RescueQuestionType {
  const candidates = [
    getLatestMistakeQuestionType(store, itemId),
    ...(store.items[itemId]?.weakQuestionTypes ?? []),
  ];

  return candidates.find(isRescueQuestionType) ?? "name";
}

function isRescueQuestionType(value: QuestionType | null | undefined): value is RescueQuestionType {
  return Boolean(value && (RESCUE_QUESTION_TYPES as readonly string[]).includes(value));
}

function getRescueMatchKind(regionId: string): RescueMatchKind {
  const seed = regionId.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return MATCH_KINDS[seed % MATCH_KINDS.length];
}

function createRescueMatchQuestion(region: MapRegionVector): MatchQuestion | null {
  const knowledge = getRegionKnowledge(region.id);

  if (!knowledge) {
    return null;
  }

  const kind = getRescueMatchKind(region.id);
  const targetRegionId = createMatchOptionId(kind, knowledge);
  return {
    id: `rescue-match-${kind}-${region.id}`,
    type: "match",
    prompt: `选择 ${region.name} 的${getMatchKindLabel(kind)}`,
    regionIds: [region.id],
    pairs: [
      {
        promptId: `rescue-match-${kind}-${region.id}`,
        prompt: region.name,
        sourceRegionId: region.id,
        targetRegionId,
        targetLabel: getMatchOptionLabel(kind, knowledge),
      },
    ],
    options: createRescueMatchOptions(kind, knowledge),
  };
}

function createRescueMatchOptions(kind: RescueMatchKind, targetKnowledge: GeographyRegionKnowledge) {
  if (kind === "region") {
    return CHINA_GEOGRAPHIC_REGION_ORDER.map((region) => ({
      id: createRegionOptionId(region),
      label: CHINA_GEOGRAPHIC_REGION_LABELS[region],
    }));
  }

  return getCandidateKnowledge(targetKnowledge)
    .map((region) => ({
      id: createMatchOptionId(kind, region),
      label: getMatchOptionLabel(kind, region),
    }))
    .filter((option, index, options) => options.findIndex((item) => item.id === option.id) === index)
    .slice(0, 6);
}

function getCandidateKnowledge(targetKnowledge: GeographyRegionKnowledge) {
  const regionsById = new Map(CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.map((region) => [region.id, region]));
  const candidateIds = [
    targetKnowledge.id,
    ...targetKnowledge.commonConfusions
      .map((confusion) => confusion.withId)
      .filter((regionId): regionId is string => Boolean(regionId)),
    ...targetKnowledge.neighbors
      .map((neighbor) => neighbor.id)
      .filter((regionId): regionId is string => Boolean(regionId)),
    ...CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions
      .filter((region) => region.region === targetKnowledge.region && region.id !== targetKnowledge.id)
      .map((region) => region.id),
    ...CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.map((region) => region.id),
  ];

  return Array.from(new Set(candidateIds))
    .map((regionId) => regionsById.get(regionId))
    .filter((region): region is GeographyRegionKnowledge => Boolean(region));
}

function createMatchOptionId(kind: RescueMatchKind, region: GeographyRegionKnowledge) {
  return kind === "region" ? createRegionOptionId(region.region) : `${kind}:${region.id}`;
}

function createRegionOptionId(region: ChinaGeographicRegion) {
  return `region:${region}`;
}

function getMatchOptionLabel(kind: RescueMatchKind, region: GeographyRegionKnowledge) {
  if (kind === "capital") {
    return region.capital;
  }

  if (kind === "abbreviation") {
    return region.abbreviation.join(" / ");
  }

  return CHINA_GEOGRAPHIC_REGION_LABELS[region.region];
}

function getMatchKindLabel(kind: RescueMatchKind) {
  if (kind === "capital") {
    return "省会";
  }

  if (kind === "abbreviation") {
    return "简称";
  }

  return "地理分区";
}

function formatAccuracy(correctCount: number, totalAttempts: number) {
  return totalAttempts === 0 ? "--" : `${Math.round((correctCount / totalAttempts) * 100)}%`;
}

export function WrongAnswerRescuePracticeApp({ mode }: { mode: TrainingMode }) {
  const masteryItemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [regionQueue, setRegionQueue] = useState(() => {
    const store = loadAndEnsureMasteryStore(masteryItemIds);
    const rescueIds = getRescueItemIds(store, masteryItemIds);
    return rescueIds
      .map((itemId) => mode.regions.find((region) => region.id === itemId))
      .filter((region): region is MapRegionVector => Boolean(region));
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [wrongTargetId, setWrongTargetId] = useState<string | null>(null);
  const [selectedMatchOption, setSelectedMatchOption] = useState("");
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [feedback, setFeedback] = useState<RescueFeedback>({
    type: "idle",
    text: "只练最近错题和薄弱项。",
  });

  const currentRegion = regionQueue[currentIndex] ?? null;
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: currentRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const currentQuestionType = currentRegion ? getRescueQuestionType(currentRegion.id, masteryStore) : "name";
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const nameQuestion = useMemo(
    () =>
      currentRegion && currentQuestionType === "name"
        ? generateNameQuestion({
            allRegions: mode.regions,
            knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
            region: currentRegion,
          })
        : null,
    [currentQuestionType, currentRegion, mode.regions],
  );
  const matchQuestion = useMemo(
    () => (currentRegion && currentQuestionType === "match" ? createRescueMatchQuestion(currentRegion) : null),
    [currentQuestionType, currentRegion],
  );
  const isFinished = currentIndex >= regionQueue.length;
  const totalAttempts = correctCount + wrongCount;
  const accuracy = formatAccuracy(correctCount, totalAttempts);

  function reloadQueue(store = loadAndEnsureMasteryStore(masteryItemIds)) {
    const rescueIds = getRescueItemIds(store, masteryItemIds);
    setMasteryStore(store);
    setRegionQueue(
      rescueIds
        .map((itemId) => mode.regions.find((region) => region.id === itemId))
        .filter((region): region is MapRegionVector => Boolean(region)),
    );
    setCurrentIndex(0);
    setCompletedIds([]);
    setWrongTargetId(null);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
    setSelectedMatchOption("");
    setCorrectCount(0);
    setWrongCount(0);
    setFeedback({
      type: rescueIds.length > 0 ? "idle" : "info",
      text: rescueIds.length > 0 ? "只练最近错题和薄弱项。" : "暂无需要救援的错题或薄弱项。",
    });
  }

  function recordRescueAnswer(questionType: RescueQuestionType, isCorrect: boolean) {
    if (!currentRegion) {
      return;
    }

    const updatedStore = recordAndSaveMasteryAnswer(masteryStore, {
      itemId: currentRegion.id,
      questionType,
      isCorrect,
      answeredAt: new Date().toISOString(),
    });
    setMasteryStore(updatedStore);
  }

  function handleCorrect() {
    if (!currentRegion) {
      return;
    }

    const nextIndex = currentIndex + 1;
    setCorrectCount((current) => current + 1);
    setCompletedIds((current) => Array.from(new Set([...current, currentRegion.id])));
    setCurrentIndex(nextIndex);
    setWrongTargetId(null);
    setSelectedMatchOption("");
    setFeedback({
      type: "success",
      text: nextIndex >= regionQueue.length ? "救援练习完成。" : `${currentRegion.name} 已修正，继续下一题。`,
    });
  }

  function handleWrong(text: string, wrongRegionId?: string) {
    setWrongCount((current) => current + 1);
    setWrongTargetId(wrongRegionId ?? null);
    setFeedback({
      type: "error",
      text,
    });
  }

  function handleLocateClick(regionId: string) {
    if (!currentRegion || currentQuestionType !== "locate" || isFinished) {
      return;
    }

    const result = evaluateAnswer(createLocateQuestion(currentRegion), { type: "locate", regionId });
    recordRescueAnswer("locate", result.isCorrect);

    if (!result.isCorrect) {
      const clickedRegion = mode.regions.find((region) => region.id === regionId);
      handleWrong(`点到了 ${clickedRegion?.name ?? "未知区域"}，目标是 ${currentRegion.name}。`, regionId);
      return;
    }

    handleCorrect();
  }

  function handleNameAnswer(answer: string) {
    if (!nameQuestion || !currentRegion || isFinished) {
      return;
    }

    const result = evaluateAnswer(nameQuestion, { type: "name", value: answer });
    recordRescueAnswer("name", result.isCorrect);

    if (!result.isCorrect) {
      handleWrong(`选择了 ${answer}，正确答案是 ${currentRegion.name}。`);
      return;
    }

    handleCorrect();
  }

  function handleMatchSubmit() {
    if (!matchQuestion || !currentRegion || !selectedMatchOption || isFinished) {
      return;
    }

    const pair = matchQuestion.pairs[0];
    const result = evaluateAnswer(matchQuestion, {
      type: "match",
      pairs: {
        [pair.promptId]: selectedMatchOption,
      },
    });
    recordRescueAnswer("match", result.isCorrect);

    if (!result.isCorrect) {
      handleWrong(`${currentRegion.name} 的${getMatchKindLabel(getRescueMatchKind(currentRegion.id))}还需要再练。`);
      return;
    }

    handleCorrect();
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Rescue</p>
          <h1>错题救援练习</h1>
        </div>
        <div className="score-card" aria-label="救援练习进度">
          <strong>
            {completedIds.length} / {regionQueue.length}
          </strong>
          <span>已修正</span>
        </div>
        <button className="restart-button" type="button" onClick={() => reloadQueue()}>
          刷新队列
        </button>
      </header>

      <section className="rescue-layout">
        <aside className="locate-target-panel" aria-label="错题救援题目">
          <div className="panel-heading">
            <h2>当前救援</h2>
            <span>{currentRegion ? QUESTION_TYPE_LABELS[currentQuestionType] : "完成"}</span>
          </div>
          <div className="target-card">
            <span>{currentRegion ? "薄弱区域" : "暂无错题"}</span>
            <strong>{currentRegion?.name ?? "无需救援"}</strong>
          </div>
          <div className={`feedback feedback-${feedback.type}`}>{feedback.text}</div>
          <div className="locate-stats-grid">
            <div>
              <strong>{correctCount}</strong>
              <span>修正</span>
            </div>
            <div>
              <strong>{wrongCount}</strong>
              <span>仍错</span>
            </div>
            <div>
              <strong>{accuracy}</strong>
              <span>准确率</span>
            </div>
            <div>
              <strong>{regionQueue.length}</strong>
              <span>队列</span>
            </div>
          </div>
          {currentQuestionType === "name" && nameQuestion ? (
            <div className="name-options" aria-label="救援识名选项">
              {nameQuestion.options?.map((option) => (
                <button
                  className="name-option"
                  disabled={isFinished}
                  key={option}
                  onClick={() => handleNameAnswer(option)}
                  type="button"
                >
                  {option}
                </button>
              ))}
            </div>
          ) : null}
          {currentQuestionType === "match" && matchQuestion ? (
            <div className="rescue-match-card">
              <label>
                <span>{matchQuestion.prompt}</span>
                <select
                  className="match-select"
                  onChange={(event) => setSelectedMatchOption(event.currentTarget.value)}
                  value={selectedMatchOption}
                >
                  <option value="">选择答案</option>
                  {matchQuestion.options?.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={!selectedMatchOption} onClick={handleMatchSubmit} type="button">
                提交
              </button>
            </div>
          ) : null}
          {regionQueue.length === 0 ? (
            <p className="empty-state">完成普通练习后，错题和薄弱项会出现在这里。</p>
          ) : null}
        </aside>

        <section className="map-panel" aria-label="错题救援地图">
          <div className="map-panel-heading">
            <div>
              <h2>{currentQuestionType === "locate" ? "点击地图作答" : "观察当前区域"}</h2>
              <p>救援模式只抽取最近错题和薄弱项</p>
            </div>
            <div className="map-tools" aria-label="救援地图工具">
              <MapFocusToggle
                disabled={!currentRegion || isFinished}
                enabled={mapFocus.autoFocusEnabled}
                onFocusTarget={mapFocus.focusCurrentTarget}
                onShowFullMap={mapFocus.showFullMap}
              />
              <div className="zoom-control" aria-label="地图缩放">
                <button
                  aria-label="缩小地图"
                  disabled={!mapFocus.canZoomOut}
                  onClick={mapFocus.handleZoomOut}
                  title="缩小地图"
                  type="button"
                >
                  -
                </button>
                <span>{Math.round(mapFocus.mapZoom * 100)}%</span>
                <button
                  aria-label="放大地图"
                  disabled={!mapFocus.canZoomIn}
                  onClick={mapFocus.handleZoomIn}
                  title="放大地图"
                  type="button"
                >
                  +
                </button>
                <button onClick={mapFocus.resetMapZoom} type="button">
                  重置
                </button>
              </div>
            </div>
          </div>
          <ChinaMap
            activeRegionId={currentRegion?.id ?? null}
            completedIds={completedIdSet}
            focusRegionId={mapFocus.focusRegionId}
            hoveredRegionId={null}
            mapZoom={mapFocus.mapZoom}
            mode={mode}
            onRegionClick={handleLocateClick}
            onRegionDoubleClick={handleLocateClick}
            showLabels={currentQuestionType !== "locate"}
            wrongTargetId={wrongTargetId}
          />
        </section>
      </section>
    </main>
  );
}
