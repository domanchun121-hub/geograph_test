import { useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import { MapFocusToggle } from "./MapFocusToggle";
import { useMapAutoFocus } from "./useMapAutoFocus";
import { CHINA_PROVINCIAL_REGION_KNOWLEDGE } from "../data/geography";
import {
  evaluateAnswer,
  generateMatchQuestion,
  getMatchItModeDefinition,
  loadAndEnsureMasteryStore,
  MATCH_IT_MODE_DEFINITIONS,
  prioritizeItemsForReview,
  recordMasteryAnswer,
  saveMasteryStore,
  validateMatchItMetadata,
} from "../training";
import type { MatchItKind, MatchPairResult, MatchQuestion } from "../training";
import type { TrainingMode } from "../types/training";

const QUESTION_BATCH_SIZE = 6;
const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;

type MatchFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

type MatchMistake = {
  id: string;
  modeLabel: string;
  prompt: string;
  submittedLabel: string;
  correctLabel: string;
};

function createInitialFeedback(kind: MatchItKind): MatchFeedback {
  const definition = getMatchItModeDefinition(kind);
  return {
    type: "idle",
    text: `为每个省级行政区选择对应的${definition.targetLabel}。`,
  };
}

function formatAccuracy(correctCount: number, totalAttempts: number) {
  if (totalAttempts === 0) {
    return "--";
  }

  return `${Math.round((correctCount / totalAttempts) * 100)}%`;
}

function getOptionLabel(question: MatchQuestion, optionId?: string) {
  if (!optionId) {
    return "未选择";
  }

  return question.options?.find((option) => option.id === optionId)?.label ?? optionId;
}

function getPairResult(pairResults: MatchPairResult[], promptId: string) {
  return pairResults.find((pairResult) => pairResult.promptId === promptId);
}

function createMistakes(
  question: MatchQuestion,
  pairResults: MatchPairResult[],
  modeLabel: string,
  attemptNumber: number,
) {
  return pairResults
    .filter((pairResult) => !pairResult.isCorrect)
    .map((pairResult) => {
      const pair = question.pairs.find((item) => item.promptId === pairResult.promptId);

      return {
        id: `${question.id}-${attemptNumber}-${pairResult.promptId}`,
        modeLabel,
        prompt: pair?.prompt ?? pairResult.promptId,
        submittedLabel: getOptionLabel(question, pairResult.submittedRegionId),
        correctLabel: getOptionLabel(question, pairResult.expectedRegionId),
      };
    });
}

export function MatchItPracticeApp({ mode }: { mode: TrainingMode }) {
  const masteryItemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [regionQueue, setRegionQueue] = useState(() =>
    prioritizeItemsForReview(mode.regions, loadAndEnsureMasteryStore(masteryItemIds), "match"),
  );
  const [matchKind, setMatchKind] = useState<MatchItKind>("capital");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => performance.now());
  const [currentAttempts, setCurrentAttempts] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [lastPairResults, setLastPairResults] = useState<MatchPairResult[]>([]);
  const [mistakes, setMistakes] = useState<MatchMistake[]>([]);
  const [results, setResults] = useState<ReturnType<typeof evaluateAnswer>[]>([]);
  const [feedback, setFeedback] = useState<MatchFeedback>(() => createInitialFeedback("capital"));

  const validation = useMemo(
    () =>
      validateMatchItMetadata({
        knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
        mapRegions: mode.regions,
      }),
    [mode.regions],
  );
  const currentRegions = useMemo(
    () => regionQueue.slice(currentIndex, currentIndex + QUESTION_BATCH_SIZE),
    [currentIndex, regionQueue],
  );
  const activeRegion = currentRegions[0] ?? null;
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: activeRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const question = useMemo(
    () =>
      validation.ok && currentRegions.length > 0
        ? generateMatchQuestion({
            kind: matchKind,
            knowledgeSet: CHINA_PROVINCIAL_REGION_KNOWLEDGE,
            questionIndex: currentIndex,
            regions: currentRegions,
          })
        : null,
    [currentIndex, currentRegions, matchKind, validation.ok],
  );
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const activeRegionId = activeRegion?.id ?? null;
  const matchDefinition = getMatchItModeDefinition(matchKind);
  const totalPairAttempts = results.reduce(
    (sum, result) => sum + (result.matchPairResults?.length ?? 0),
    0,
  );
  const correctPairCount = results.reduce(
    (sum, result) =>
      sum + (result.matchPairResults?.filter((pairResult) => pairResult.isCorrect).length ?? 0),
    0,
  );
  const wrongPairCount = totalPairAttempts - correctPairCount;
  const accuracy = formatAccuracy(correctPairCount, totalPairAttempts);
  const selectedAnswerCount = question
    ? question.pairs.filter((pair) => Boolean(selectedAnswers[pair.promptId])).length
    : 0;
  const isFinished = currentIndex >= regionQueue.length;
  const canSubmit = Boolean(question) && selectedAnswerCount === question?.pairs.length && !isFinished;

  function resetPractice(nextKind = matchKind) {
    setRegionQueue(prioritizeItemsForReview(mode.regions, masteryStore, "match"));
    setCurrentIndex(0);
    setCompletedIds([]);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
    setQuestionStartedAt(performance.now());
    setCurrentAttempts(0);
    setSelectedAnswers({});
    setLastPairResults([]);
    setMistakes([]);
    setResults([]);
    setFeedback(createInitialFeedback(nextKind));
  }

  function handleKindChange(nextKind: MatchItKind) {
    setMatchKind(nextKind);
    resetPractice(nextKind);
  }

  function handleAnswerChange(promptId: string, answerId: string) {
    setSelectedAnswers((current) => ({
      ...current,
      [promptId]: answerId,
    }));
  }

  function handleSubmit() {
    if (!question || !canSubmit) {
      return;
    }

    const attemptNumber = currentAttempts + 1;
    const submittedPairs = Object.fromEntries(
      question.pairs.map((pair) => [pair.promptId, selectedAnswers[pair.promptId] ?? ""]),
    );
    const answeredAt = new Date().toISOString();
    const result = evaluateAnswer(
      question,
      {
        type: "match",
        pairs: submittedPairs,
      },
      {
        answeredAt,
        attemptNumber,
        responseTimeMs: Math.round(performance.now() - questionStartedAt),
      },
    );
    const pairResults = result.matchPairResults ?? [];
    const wrongCount = pairResults.filter((pairResult) => !pairResult.isCorrect).length;

    setResults((current) => [...current, result]);
    setCurrentAttempts(attemptNumber);
    setLastPairResults(pairResults);
    setMasteryStore((current) => {
      const updatedStore = pairResults.reduce((store, pairResult) => {
        const pair = question.pairs.find((item) => item.promptId === pairResult.promptId);

        if (!pair) {
          return store;
        }

        return recordMasteryAnswer(store, {
          itemId: pair.sourceRegionId,
          questionType: "match",
          isCorrect: pairResult.isCorrect,
          answeredAt,
        });
      }, current);

      saveMasteryStore(updatedStore);
      return updatedStore;
    });

    if (!result.isCorrect) {
      setMistakes((current) => [
        ...current,
        ...createMistakes(question, pairResults, matchDefinition.label, attemptNumber),
      ]);
      setFeedback({
        type: "error",
        text: `${wrongCount} 项需要重选。保留本题，修改后再提交。`,
      });
      return;
    }

    const nextIndex = currentIndex + QUESTION_BATCH_SIZE;
    setCompletedIds((current) => Array.from(new Set([...current, ...question.regionIds])));
    setCurrentIndex(nextIndex);
    setCurrentAttempts(0);
    setSelectedAnswers({});
    setLastPairResults([]);
    setQuestionStartedAt(performance.now());
    setFeedback({
      type: "success",
      text:
        nextIndex >= regionQueue.length
          ? "全部匹配完成。"
          : `本组${matchDefinition.targetLabel}匹配正确，继续下一组。`,
    });
  }

  if (!validation.ok) {
    return (
      <main className="app-shell">
        <header className="top-bar">
          <div>
            <p className="eyebrow">Match It</p>
            <h1>中国省份配对训练</h1>
          </div>
          <div className="score-card" aria-label="配对训练元数据状态">
            <strong>{validation.actualRegionCount}</strong>
            <span>当前区域</span>
          </div>
        </header>
        <section className="match-validation-panel">
          <h2>结构化元数据不完整</h2>
          <div className="feedback feedback-error">
            Match It 需要全部 {validation.expectedRegionCount} 个省级区域具备 name、capital、abbreviation、region 元数据。
          </div>
          <ul className="match-validation-list">
            {validation.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Match It</p>
          <h1>中国省份配对训练</h1>
        </div>
        <div className="score-card" aria-label="配对训练进度">
          <strong>
            {completedIds.length} / {mode.regions.length}
          </strong>
          <span>已完成</span>
        </div>
        <button className="restart-button" type="button" onClick={() => resetPractice()}>
          重新开始
        </button>
      </header>

      <section className="match-it-layout">
        <aside className="locate-target-panel" aria-label="配对训练设置">
          <div className="panel-heading">
            <h2>匹配类型</h2>
            <span>{matchDefinition.targetLabel}</span>
          </div>
          <div className="segmented-control match-kind-selector" aria-label="配对类型">
            {MATCH_IT_MODE_DEFINITIONS.map((definition) => (
              <button
                className={matchKind === definition.id ? "is-active" : ""}
                key={definition.id}
                onClick={() => handleKindChange(definition.id)}
                type="button"
              >
                {definition.label}
              </button>
            ))}
          </div>
          <div className="target-card">
            <span>{isFinished ? "训练完成" : "当前任务"}</span>
            <strong>{isFinished ? "全部配对" : matchDefinition.targetLabel}</strong>
          </div>
          <div className={`feedback feedback-${feedback.type}`}>{feedback.text}</div>
          <div className="locate-stats-grid">
            <div>
              <strong>{correctPairCount}</strong>
              <span>正确项</span>
            </div>
            <div>
              <strong>{wrongPairCount}</strong>
              <span>错误项</span>
            </div>
            <div>
              <strong>{accuracy}</strong>
              <span>准确率</span>
            </div>
            <div>
              <strong>{currentAttempts}</strong>
              <span>本组尝试</span>
            </div>
          </div>
          {mistakes.length > 0 ? (
            <ol className="match-wrong-list" aria-label="配对错题">
              {mistakes.slice(-6).map((mistake) => (
                <li key={mistake.id}>
                  <strong>{mistake.prompt}</strong>
                  <span>
                    {mistake.modeLabel}: {mistake.submittedLabel} / 应为 {mistake.correctLabel}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty-state">暂无错题</p>
          )}
        </aside>

        <section className="map-panel" aria-label="中国省份配对地图">
          <div className="map-panel-heading">
            <div>
              <h2>{matchDefinition.prompt}</h2>
              <p>完成当前列表后，地图会标记这一组省级区域</p>
            </div>
            <div className="map-tools" aria-label="配对训练地图工具">
              <MapFocusToggle
                disabled={!activeRegion || isFinished}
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
          <div className="match-list" aria-label="配对题目列表">
            {question ? (
              question.pairs.map((pair) => {
                const pairResult = getPairResult(lastPairResults, pair.promptId);

                return (
                  <label
                    className={[
                      "match-row",
                      pairResult?.isCorrect ? "is-correct" : "",
                      pairResult && !pairResult.isCorrect ? "is-wrong" : "",
                    ].join(" ")}
                    key={pair.promptId}
                  >
                    <span className="match-prompt">{pair.prompt}</span>
                    <select
                      className="match-select"
                      disabled={isFinished}
                      onChange={(event) => handleAnswerChange(pair.promptId, event.currentTarget.value)}
                      value={selectedAnswers[pair.promptId] ?? ""}
                    >
                      <option value="">{matchDefinition.emptyOptionLabel}</option>
                      {question.options?.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })
            ) : (
              <p className="empty-state">本模式已完成</p>
            )}
          </div>
          <div className="match-actions">
            <span>
              已选择 {selectedAnswerCount} / {question?.pairs.length ?? 0}
            </span>
            <button disabled={!canSubmit} onClick={handleSubmit} type="button">
              提交本组
            </button>
          </div>
          <div className="map-legend" aria-label="配对训练地图状态说明">
            <span className="legend-item legend-pending">当前</span>
            <span className="legend-item legend-correct">已完成</span>
          </div>
          <ChinaMap
            activeRegionId={activeRegionId}
            completedIds={completedIdSet}
            focusRegionId={mapFocus.focusRegionId}
            hoveredRegionId={null}
            mapZoom={mapFocus.mapZoom}
            mode={mode}
            onRegionDoubleClick={() => undefined}
            showLabels
            wrongTargetId={null}
          />
        </section>
      </section>
    </main>
  );
}
