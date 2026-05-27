import { useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import { MapFocusToggle } from "./MapFocusToggle";
import { useMapAutoFocus } from "./useMapAutoFocus";
import { CHINA_PROVINCIAL_REGION_KNOWLEDGE } from "../data/geography";
import {
  evaluateAnswer,
  generateNameQuestion,
  loadAndEnsureMasteryStore,
  prioritizeItemsForReview,
  recordAndSaveMasteryAnswer,
} from "../training";
import type { AnswerResult, NameQuestion } from "../training";
import type { MapRegionVector, TrainingMode } from "../types/training";

const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;

type NameFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

function formatAccuracy(correctCount: number, totalAttempts: number) {
  if (totalAttempts === 0) {
    return "--";
  }

  return `${Math.round((correctCount / totalAttempts) * 100)}%`;
}

function getSubmittedName(result: AnswerResult) {
  return result.submittedAnswer.type === "name" ? result.submittedAnswer.value : "";
}

function getCorrectName(result: AnswerResult) {
  return result.correctAnswer.type === "name" ? result.correctAnswer.acceptedAnswers[0] : "";
}

function createQuestion(region: MapRegionVector, allRegions: MapRegionVector[]): NameQuestion {
  return generateNameQuestion({
    allRegions,
    knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
    region,
  });
}

export function NameItPracticeApp({ mode }: { mode: TrainingMode }) {
  const masteryItemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [regionQueue, setRegionQueue] = useState(() =>
    prioritizeItemsForReview(mode.regions, loadAndEnsureMasteryStore(masteryItemIds), "name"),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => performance.now());
  const [currentAttempts, setCurrentAttempts] = useState(0);
  const [lastWrongName, setLastWrongName] = useState<string | null>(null);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [feedback, setFeedback] = useState<NameFeedback>({
    type: "idle",
    text: "看地图高亮区域，从选项中选择正确名称。",
  });

  const currentRegion = regionQueue[currentIndex] ?? null;
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: currentRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const question = useMemo(
    () => (currentRegion ? createQuestion(currentRegion, mode.regions) : null),
    [currentRegion, mode.regions],
  );
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const correctCount = results.filter((result) => result.isCorrect).length;
  const wrongResults = results.filter((result) => !result.isCorrect);
  const totalAttempts = results.length;
  const accuracy = formatAccuracy(correctCount, totalAttempts);
  const isFinished = currentIndex >= regionQueue.length;

  function handleAnswer(selectedName: string) {
    if (!question || !currentRegion || isFinished) {
      return;
    }

    const attemptNumber = currentAttempts + 1;
    const responseTimeMs = Math.round(performance.now() - questionStartedAt);
    const answeredAt = new Date().toISOString();
    const result = evaluateAnswer(
      question,
      {
        type: "name",
        value: selectedName,
      },
      {
        answeredAt,
        attemptNumber,
        responseTimeMs,
      },
    );

    setResults((current) => [...current, result]);
    setCurrentAttempts(attemptNumber);
    setMasteryStore((current) =>
      recordAndSaveMasteryAnswer(current, {
        itemId: currentRegion.id,
        questionType: "name",
        isCorrect: result.isCorrect,
        answeredAt,
      }),
    );

    if (!result.isCorrect) {
      setLastWrongName(selectedName);
      setFeedback({
        type: "error",
        text: `选择了 ${selectedName}，高亮区域是 ${currentRegion.name}。再选一次。`,
      });
      return;
    }

    const nextIndex = currentIndex + 1;
    setCompletedIds((current) => Array.from(new Set([...current, currentRegion.id])));
    setCurrentIndex(nextIndex);
    setCurrentAttempts(0);
    setLastWrongName(null);
    setQuestionStartedAt(performance.now());
    setFeedback({
      type: "success",
      text:
        nextIndex >= regionQueue.length
          ? `全部完成。最后一题正确答案是 ${currentRegion.name}。`
          : `${currentRegion.name} 正确。继续下一题。`,
    });
  }

  function handleRestart() {
    setRegionQueue(prioritizeItemsForReview(mode.regions, masteryStore, "name"));
    setCurrentIndex(0);
    setCompletedIds([]);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
    setQuestionStartedAt(performance.now());
    setCurrentAttempts(0);
    setLastWrongName(null);
    setResults([]);
    setFeedback({
      type: "idle",
      text: "看地图高亮区域，从选项中选择正确名称。",
    });
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Name It</p>
          <h1>中国省份识名训练</h1>
        </div>
        <div className="score-card" aria-label="识名训练进度">
          <strong>
            {completedIds.length} / {mode.regions.length}
          </strong>
          <span>已识别</span>
        </div>
        <button className="restart-button" type="button" onClick={handleRestart}>
          重新开始
        </button>
      </header>

      <section className="name-it-layout">
        <aside className="locate-target-panel" aria-label="识名训练题目">
          <div className="panel-heading">
            <h2>选择名称</h2>
            <span>
              第 {Math.min(currentIndex + 1, mode.regions.length)} / {mode.regions.length} 题
            </span>
          </div>
          <div className="target-card">
            <span>{isFinished ? "训练完成" : "地图高亮区域"}</span>
            <strong>{isFinished ? "全部省份" : "是哪一省？"}</strong>
          </div>
          <div className={`feedback feedback-${feedback.type}`}>{feedback.text}</div>
          <div className="name-options" aria-label="省份名称选项">
            {question?.options?.map((option) => (
              <button
                className={[
                  "name-option",
                  lastWrongName === option ? "is-wrong" : "",
                  option === currentRegion?.name && lastWrongName ? "is-correct-hint" : "",
                ].join(" ")}
                disabled={isFinished}
                key={option}
                onClick={() => handleAnswer(option)}
                type="button"
              >
                {option}
              </button>
            ))}
          </div>
          <div className="locate-stats-grid">
            <div>
              <strong>{correctCount}</strong>
              <span>正确</span>
            </div>
            <div>
              <strong>{wrongResults.length}</strong>
              <span>错误</span>
            </div>
            <div>
              <strong>{accuracy}</strong>
              <span>准确率</span>
            </div>
            <div>
              <strong>{currentAttempts}</strong>
              <span>本题尝试</span>
            </div>
          </div>
          {wrongResults.length > 0 ? (
            <ol className="name-wrong-list" aria-label="识名错题">
              {wrongResults.slice(-5).map((result, index) => (
                <li key={`${result.questionId}-${result.attemptNumber}-${index}`}>
                  <strong>{getCorrectName(result)}</strong>
                  <span>误选 {getSubmittedName(result)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty-state">暂无错题</p>
          )}
        </aside>

        <section className="map-panel" aria-label="中国省份识名地图">
          <div className="map-panel-heading">
            <div>
              <h2>观察高亮区域</h2>
              <p>地图会高亮一个省级行政区，请从左侧选项作答</p>
            </div>
            <div className="map-tools" aria-label="识名训练地图工具">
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
          <div className="map-legend" aria-label="识名训练地图状态说明">
            <span className="legend-item legend-pending">当前</span>
            <span className="legend-item legend-correct">已答</span>
          </div>
          <ChinaMap
            activeRegionId={currentRegion?.id ?? null}
            completedIds={completedIdSet}
            focusRegionId={mapFocus.focusRegionId}
            hoveredRegionId={null}
            mapZoom={mapFocus.mapZoom}
            mode={mode}
            onRegionDoubleClick={() => undefined}
            showLabels={false}
            wrongTargetId={null}
          />
        </section>
      </section>
    </main>
  );
}
