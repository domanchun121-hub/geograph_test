import { useEffect, useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import { MapFocusToggle } from "./MapFocusToggle";
import { useMapAutoFocus } from "./useMapAutoFocus";
import {
  evaluateAnswer,
  loadAndEnsureMasteryStore,
  prioritizeItemsForReview,
  recordAndSaveMasteryAnswer,
} from "../training";
import type { AnswerResult, LocateQuestion } from "../training";
import type { MapRegionVector, TrainingMode } from "../types/training";

const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;
const WRONG_TARGET_HIGHLIGHT_MS = 900;

type LocateFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

function createLocateQuestion(region: MapRegionVector): LocateQuestion {
  return {
    id: `locate-${region.id}`,
    type: "locate",
    prompt: `请在地图上点击：${region.name}`,
    regionIds: [region.id],
    targetRegionId: region.id,
    targetName: region.name,
  };
}

function formatSeconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)} 秒`;
}

export function LocateItPracticeApp({ mode }: { mode: TrainingMode }) {
  const masteryItemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [regionQueue, setRegionQueue] = useState(() =>
    prioritizeItemsForReview(mode.regions, loadAndEnsureMasteryStore(masteryItemIds), "locate"),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [wrongTargetId, setWrongTargetId] = useState<string | null>(null);
  const [showMapLabels, setShowMapLabels] = useState(false);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => performance.now());
  const [currentAttempts, setCurrentAttempts] = useState(0);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [feedback, setFeedback] = useState<LocateFeedback>({
    type: "idle",
    text: "看目标名称，点击地图上的对应省级行政区。",
  });

  const currentRegion = regionQueue[currentIndex] ?? null;
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: currentRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const correctCount = results.filter((result) => result.isCorrect).length;
  const wrongCount = results.filter((result) => !result.isCorrect).length;
  const totalAttempts = results.length;
  const averageResponseTimeMs =
    results.length === 0
      ? 0
      : results.reduce((sum, result) => sum + (result.responseTimeMs ?? 0), 0) / results.length;
  const isFinished = currentIndex >= regionQueue.length;

  useEffect(() => {
    if (!wrongTargetId) {
      return;
    }

    const timeoutId = window.setTimeout(() => setWrongTargetId(null), WRONG_TARGET_HIGHLIGHT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [wrongTargetId]);

  function handleRegionClick(regionId: string) {
    if (!currentRegion || isFinished) {
      return;
    }

    const now = performance.now();
    const attemptNumber = currentAttempts + 1;
    const responseTimeMs = Math.round(now - questionStartedAt);
    const question = createLocateQuestion(currentRegion);
    const answeredAt = new Date().toISOString();
    const result = evaluateAnswer(
      question,
      {
        type: "locate",
        regionId,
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
        questionType: "locate",
        isCorrect: result.isCorrect,
        answeredAt,
      }),
    );

    if (!result.isCorrect) {
      const clickedRegion = mode.regions.find((region) => region.id === regionId);
      setWrongTargetId(regionId);
      setFeedback({
        type: "error",
        text: `点到了 ${clickedRegion?.name ?? "未知区域"}，目标是 ${currentRegion.name}。继续找。`,
      });
      return;
    }

    const nextIndex = currentIndex + 1;
    const responseText = formatSeconds(responseTimeMs);
    setCompletedIds((current) => Array.from(new Set([...current, regionId])));
    setCurrentIndex(nextIndex);
    setCurrentAttempts(0);
    setQuestionStartedAt(performance.now());
    setFeedback({
      type: "success",
      text:
        nextIndex >= regionQueue.length
          ? `全部完成。最后一题用时 ${responseText}，尝试 ${attemptNumber} 次。`
          : `${currentRegion.name} 正确，用时 ${responseText}，尝试 ${attemptNumber} 次。`,
    });
  }

  function handleRestart() {
    setRegionQueue(prioritizeItemsForReview(mode.regions, masteryStore, "locate"));
    setCurrentIndex(0);
    setCompletedIds([]);
    setWrongTargetId(null);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
    setShowMapLabels(false);
    setQuestionStartedAt(performance.now());
    setCurrentAttempts(0);
    setResults([]);
    setFeedback({
      type: "idle",
      text: "看目标名称，点击地图上的对应省级行政区。",
    });
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Locate It</p>
          <h1>中国省份定位训练</h1>
        </div>
        <div className="score-card" aria-label="定位训练进度">
          <strong>
            {correctCount} / {mode.regions.length}
          </strong>
          <span>已定位</span>
        </div>
        <button className="restart-button" type="button" onClick={handleRestart}>
          重新开始
        </button>
      </header>

      <section className="locate-layout">
        <aside className="locate-target-panel" aria-label="当前定位目标">
          <div className="panel-heading">
            <h2>当前目标</h2>
            <span>
              第 {Math.min(currentIndex + 1, mode.regions.length)} / {mode.regions.length} 题
            </span>
          </div>
          {currentRegion ? (
            <div className="target-card">
              <span>请点击</span>
              <strong>{currentRegion.name}</strong>
            </div>
          ) : (
            <div className="target-card">
              <span>训练完成</span>
              <strong>全部省级行政区</strong>
            </div>
          )}
          <div className={`feedback feedback-${feedback.type}`}>{feedback.text}</div>
          <div className="locate-stats-grid">
            <div>
              <strong>{correctCount}</strong>
              <span>正确</span>
            </div>
            <div>
              <strong>{wrongCount}</strong>
              <span>错误</span>
            </div>
            <div>
              <strong>{currentAttempts}</strong>
              <span>本题尝试</span>
            </div>
            <div>
              <strong>{totalAttempts}</strong>
              <span>总点击</span>
            </div>
          </div>
          <p className="locate-response-time">
            平均响应时间：{totalAttempts === 0 ? "--" : formatSeconds(averageResponseTimeMs)}
          </p>
        </aside>

        <section className="map-panel" aria-label="中国省份定位地图">
          <div className="map-panel-heading">
            <div>
              <h2>点击地图作答</h2>
              <p>点击当前目标所在的省级行政区</p>
            </div>
            <div className="map-tools" aria-label="定位训练地图工具">
              <MapFocusToggle
                disabled={!currentRegion || isFinished}
                enabled={mapFocus.autoFocusEnabled}
                onFocusTarget={mapFocus.focusCurrentTarget}
                onShowFullMap={mapFocus.showFullMap}
              />
              <div className="segmented-control" aria-label="省名显示模式">
                <button
                  className={showMapLabels ? "is-active" : ""}
                  onClick={() => setShowMapLabels(true)}
                  type="button"
                >
                  显示省名
                </button>
                <button
                  className={!showMapLabels ? "is-active" : ""}
                  onClick={() => setShowMapLabels(false)}
                  type="button"
                >
                  隐藏省名
                </button>
              </div>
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
          <div className="map-legend" aria-label="定位训练地图状态说明">
            <span className="legend-item legend-pending">待答</span>
            <span className="legend-item legend-correct">正确</span>
            <span className="legend-item legend-wrong">错误</span>
          </div>
          <ChinaMap
            completedIds={completedIdSet}
            focusRegionId={mapFocus.focusRegionId}
            hoveredRegionId={null}
            mapZoom={mapFocus.mapZoom}
            mode={mode}
            onRegionClick={handleRegionClick}
            onRegionDoubleClick={handleRegionClick}
            showLabels={showMapLabels}
            wrongTargetId={wrongTargetId}
          />
        </section>
      </section>
    </main>
  );
}
