import { useEffect, useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import { HintPanel } from "./HintPanel";
import { MapFocusToggle } from "./MapFocusToggle";
import { StarRating } from "./StarRating";
import { useMapAutoFocus } from "./useMapAutoFocus";
import { useTransientValue } from "./useTransientValue";
import {
  buildLearningStatusById,
  calculateStarRating,
  createQuestionForTask,
  createEmptyStreak,
  DEFAULT_RETRY_POLICY,
  evaluateAnswer,
  findGeoFeature,
  getHintsForTask,
  getLocalDateKey,
  getMapRegionForFeature,
  getTaskTypeLabel as getContentTaskTypeLabel,
  loadAndEnsureMasteryStore,
  recordAndSaveMasteryAnswer,
  requeueTaskAfterGap,
  saveDailyPracticeSummary,
  updateStreak,
} from "../training";
import type {
  AnswerResult,
  GeoContentPackage,
  MatchQuestion,
  PracticeSummaryKind,
  PracticeTask,
  QuestionAnswer,
  RetryPolicy,
  StreakState,
} from "../training";
import type { GeoFeature } from "../geo";
import type { MapRegionVector } from "../types/training";

const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;
const WRONG_TARGET_HIGHLIGHT_MS = 900;

type ChallengeFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

function formatSeconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)} 秒`;
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function getTargetActionLabel(task: PracticeTask | null, isFinished: boolean) {
  if (isFinished || !task) {
    return "训练完成";
  }

  if (task.type === "locate") {
    return "请点击";
  }

  if (task.type === "name") {
    return "请选择名称";
  }

  return "请选择属性";
}

function getTargetTitle({
  contentPackage,
  feature,
  isFinished,
  region,
  task,
}: {
  contentPackage: GeoContentPackage;
  feature: GeoFeature | null;
  isFinished: boolean;
  region: MapRegionVector | null;
  task: PracticeTask | null;
}) {
  if (isFinished || !task) {
    return "查看结果";
  }

  const factoryTitle = contentPackage.questionFactory.getTargetTitle?.({
    contentPackage,
    isFinished,
    task,
  });

  if (factoryTitle) {
    return factoryTitle;
  }

  const taskTypeLabel = getContentTaskTypeLabel(contentPackage, task);

  if (task.type === "name") {
    return "地图高亮区域是哪一省？";
  }

  if (task.type === "match") {
    return `${feature?.name ?? region?.name ?? task.targetId} 的${taskTypeLabel}`;
  }

  return feature?.name ?? region?.name ?? task.targetId;
}

function getAnswerLabel(answer: QuestionAnswer) {
  if (answer.type === "name") {
    return answer.value;
  }

  return "";
}

function getMatchPair(question: MatchQuestion | null) {
  return question?.pairs[0] ?? null;
}

export function MapChallengeSession({
  allowHints,
  allowLabelToggle = true,
  contentPackage,
  eyebrow,
  kind,
  onBack,
  queue,
  revealAnswerAfterEachQuestion = true,
  retryPolicy = DEFAULT_RETRY_POLICY,
  sessionId,
  showLabelsInitially = false,
  timeLimitSeconds,
  title,
}: {
  allowHints: boolean;
  allowLabelToggle?: boolean;
  contentPackage: GeoContentPackage;
  eyebrow: string;
  kind: PracticeSummaryKind;
  onBack?: () => void;
  queue: PracticeTask[];
  revealAnswerAfterEachQuestion?: boolean;
  retryPolicy?: RetryPolicy;
  sessionId: string;
  showLabelsInitially?: boolean;
  timeLimitSeconds?: number;
  title: string;
}) {
  const mode = contentPackage.mode;
  const masteryItemIds = useMemo(
    () => contentPackage.layers.flatMap((layer) => layer.features.map((feature) => feature.id)),
    [contentPackage.layers],
  );
  const [taskQueue, setTaskQueue] = useState(() => queue);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [currentAttemptCount, setCurrentAttemptCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedback, setFeedback] = useState<ChallengeFeedback>({
    type: "idle",
    text: allowHints ? "点击地图作答；卡住时可以使用提示，但会影响星级。" : "考试模式不提供提示，完成后统一看报告。",
  });
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [hintCount, setHintCount] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => performance.now());
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [selectedMatchOption, setSelectedMatchOption] = useState("");
  const [showMapLabels, setShowMapLabels] = useState(showLabelsInitially);
  const [startedAt] = useState(() => Date.now());
  const [streak, setStreak] = useState<StreakState>(() => createEmptyStreak());
  const [summarySaved, setSummarySaved] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(timeLimitSeconds ?? null);
  const {
    clear: clearWrongTarget,
    show: showWrongTarget,
    value: wrongTargetId,
  } = useTransientValue<string | null>(null, WRONG_TARGET_HIGHLIGHT_MS);

  const currentTask = taskQueue[currentIndex] ?? null;
  const currentFeature = useMemo(
    () => (currentTask ? findGeoFeature(contentPackage, currentTask.targetId) : null),
    [contentPackage, currentTask],
  );
  const currentRegion = useMemo(
    () => (currentTask ? getMapRegionForFeature(contentPackage, currentTask.targetId) : null),
    [contentPackage, currentTask],
  );
  const currentQuestion = useMemo(
    () => (currentTask ? createQuestionForTask(contentPackage, currentTask) : null),
    [contentPackage, currentTask],
  );
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: currentRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const statusById = useMemo(
    () => buildLearningStatusById(masteryStore, masteryItemIds),
    [masteryItemIds, masteryStore],
  );
  const allHints = currentTask ? getHintsForTask(contentPackage, currentTask) : [];
  const visibleHints = allHints.slice(0, hintLevel);
  const correctCount = results.filter((result) => result.isCorrect).length;
  const wrongCount = results.length - correctCount;
  const averageResponseTimeMs =
    results.length === 0
      ? 0
      : results.reduce((sum, result) => sum + (result.responseTimeMs ?? 0), 0) / results.length;
  const isTimeUp = timeRemaining !== null && timeRemaining <= 0;
  const isFinished = taskQueue.length === 0 || currentIndex >= taskQueue.length || isTimeUp;
  const accuracy = results.length === 0 ? 0 : correctCount / results.length;
  const starRating = calculateStarRating({
    accuracy,
    averageResponseTimeMs,
    completed: isFinished && results.length > 0,
    hintCount,
    wrongCount,
  });
  const matchQuestion = currentQuestion?.type === "match" ? currentQuestion : null;
  const matchPair = getMatchPair(matchQuestion);

  useEffect(() => {
    setTaskQueue(queue);
    setCurrentIndex(0);
    setCurrentAttemptCount(0);
    setCompletedIds([]);
    setHintCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
    setResults([]);
    setSelectedMatchOption("");
    setShowMapLabels(showLabelsInitially);
    setStreak(createEmptyStreak());
    setSummarySaved(false);
    setTimeRemaining(timeLimitSeconds ?? null);
    clearWrongTarget();
  }, [clearWrongTarget, queue, sessionId, showLabelsInitially, timeLimitSeconds]);

  useEffect(() => {
    setCurrentAttemptCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
    setSelectedMatchOption("");
  }, [currentTask?.id]);

  useEffect(() => {
    if (timeLimitSeconds === undefined || isFinished) {
      return;
    }

    const timerId = window.setInterval(() => {
      setTimeRemaining((current) => (current === null ? null : Math.max(0, current - 1)));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isFinished, timeLimitSeconds]);

  useEffect(() => {
    if (!isFinished || summarySaved) {
      return;
    }

    saveDailyPracticeSummary({
      accuracy,
      averageResponseTimeMs,
      completedAt: new Date().toISOString(),
      completedCount: correctCount,
      date: getLocalDateKey(),
      hintCount,
      id: `${kind}:${sessionId}:${getLocalDateKey()}`,
      kind,
      label: title,
      stars: starRating.stars,
      totalCount: taskQueue.length,
      wrongCount,
    });
    setSummarySaved(true);
  }, [
    accuracy,
    averageResponseTimeMs,
    correctCount,
    hintCount,
    isFinished,
    kind,
    sessionId,
    starRating.stars,
    summarySaved,
    taskQueue.length,
    title,
    wrongCount,
  ]);

  function handleSubmitAnswer(answer: QuestionAnswer) {
    if (!currentTask || !currentQuestion || isFinished) {
      return;
    }

    const answeredAt = new Date().toISOString();
    const attemptNumber = currentAttemptCount + 1;
    const result = evaluateAnswer(currentQuestion, answer, {
      answeredAt,
      attemptNumber,
      responseTimeMs: Math.round(performance.now() - questionStartedAt),
    });
    const nextStreak = updateStreak(streak, result.isCorrect);

    if (answer.type === "locate" && !result.isCorrect) {
      showWrongTarget(answer.regionId);
    }

    setResults((current) => [...current, result]);
    setStreak(nextStreak);
    setMasteryStore((current) =>
      recordAndSaveMasteryAnswer(current, {
        answeredAt,
        isCorrect: result.isCorrect,
        itemId: currentTask.targetId,
        questionType: currentQuestion.type,
      }),
    );

    if (result.isCorrect) {
      if (currentRegion) {
        setCompletedIds((current) => Array.from(new Set([...current, currentRegion.id])));
      }
      setFeedback({
        type: "success",
        text: createFeedbackText(result.isCorrect, currentTask, currentRegion, answer, nextStreak, false),
      });
      advanceToNextTask();
      return;
    }

    if (attemptNumber < retryPolicy.maxAttemptsPerTask) {
      setCurrentAttemptCount(attemptNumber);
      setFeedback({
        type: "error",
        text: createFeedbackText(result.isCorrect, currentTask, currentRegion, answer, nextStreak, true),
      });
      setQuestionStartedAt(performance.now());
      setSelectedMatchOption("");
      return;
    }

    setTaskQueue((current) =>
      requeueTaskAfterGap(
        current,
        currentTask,
        currentIndex,
        retryPolicy.requeueAfter,
        retryPolicy.maxRequeuesPerTask,
      ),
    );
    setFeedback({
      type: "error",
      text: createFeedbackText(result.isCorrect, currentTask, currentRegion, answer, nextStreak, false),
    });
    advanceToNextTask();
  }

  function advanceToNextTask() {
    setCurrentIndex((current) => current + 1);
    setCurrentAttemptCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
    setSelectedMatchOption("");
  }

  function handleRegionClick(regionId: string) {
    if (currentTask?.type !== "locate") {
      return;
    }

    handleSubmitAnswer({
      type: "locate",
      regionId,
    });
  }

  function handleRevealHint() {
    if (!allowHints || !currentTask) {
      return;
    }

    if (hintLevel >= allHints.length) {
      return;
    }

    setHintLevel((current) => current + 1);
    setHintCount((current) => current + 1);
  }

  function handleMatchSubmit() {
    if (!matchPair || !selectedMatchOption) {
      return;
    }

    handleSubmitAnswer({
      type: "match",
      pairs: {
        [matchPair.promptId]: selectedMatchOption,
      },
    });
  }

  function createFeedbackText(
    isCorrect: boolean,
    task: PracticeTask,
    targetRegion: MapRegionVector | null,
    answer: QuestionAnswer,
    nextStreak: StreakState,
    willRetryImmediately: boolean,
  ) {
    if (!revealAnswerAfterEachQuestion) {
      return "已记录，继续下一题。";
    }

    if (!isCorrect) {
      const retryText = willRetryImmediately ? "再试一次。" : "已加入稍后复现。";
      const targetName = currentFeature?.name ?? targetRegion?.name ?? task.targetId;

      if (task.type === "locate" && answer.type === "locate") {
        const clickedRegion = mode.regions.find((region) => region.id === answer.regionId);
        return `点到了 ${clickedRegion?.name ?? "未知区域"}，目标是 ${targetName}。${retryText}`;
      }

      if (task.type === "name") {
        return `选择了 ${getAnswerLabel(answer) || "空答案"}，高亮区域还需要再认。${retryText}`;
      }

      return `${targetName} 的${getContentTaskTypeLabel(contentPackage, task)}还需要再练。${retryText}`;
    }

    const targetName = currentFeature?.name ?? targetRegion?.name ?? task.targetId;
    const correctText = `${targetName} ${getContentTaskTypeLabel(contentPackage, task)}正确`;

    if (nextStreak.lastMilestone === nextStreak.current) {
      return `${correctText}，已连对 ${nextStreak.current} 题。`;
    }

    return `${correctText}。`;
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
        </div>
        <div className="score-card" aria-label="挑战进度">
          <strong>
            {correctCount} / {taskQueue.length}
          </strong>
          <span>{timeRemaining === null ? "已答对" : `剩 ${timeRemaining}s`}</span>
        </div>
        {onBack ? (
          <button className="restart-button" type="button" onClick={onBack}>
            返回
          </button>
        ) : null}
      </header>

      <section className="challenge-layout">
        <aside className="locate-target-panel" aria-label="挑战题目">
          <div className="panel-heading">
            <h2>当前目标</h2>
            <span>
              第 {Math.min(currentIndex + 1, taskQueue.length)} / {taskQueue.length} 题
            </span>
          </div>
          <div className="target-card">
            <span>{getTargetActionLabel(currentTask, isFinished)}</span>
            <strong>
              {getTargetTitle({
                contentPackage,
                feature: currentFeature,
                isFinished,
                region: currentRegion,
                task: currentTask,
              })}
            </strong>
          </div>
          <div className={`feedback feedback-${feedback.type}`}>{feedback.text}</div>

          {currentQuestion?.type === "name" ? (
            <div className="name-options" aria-label="识名选项">
              {currentQuestion.options?.map((option) => (
                <button disabled={isFinished} key={option} onClick={() => handleSubmitAnswer({ type: "name", value: option })} type="button">
                  {option}
                </button>
              ))}
            </div>
          ) : null}

          {matchQuestion && matchPair ? (
            <div className="rescue-match-card">
              <label>
                <span>{matchQuestion.prompt}</span>
                <select
                  className="match-select"
                  disabled={isFinished}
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
              <button disabled={!selectedMatchOption || isFinished} onClick={handleMatchSubmit} type="button">
                提交
              </button>
            </div>
          ) : null}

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
              <strong>{formatPercent(accuracy)}</strong>
              <span>准确率</span>
            </div>
            <div>
              <strong>{streak.best}</strong>
              <span>最佳连对</span>
            </div>
          </div>
          <p className="locate-response-time">
            平均响应时间：{results.length === 0 ? "--" : formatSeconds(averageResponseTimeMs)}
          </p>
          {isFinished ? (
            <StarRating label={starRating.label} reason={starRating.reason} stars={starRating.stars} />
          ) : allowHints ? (
            <HintPanel
              canRevealMore={hintLevel < allHints.length}
              hints={visibleHints}
              onRevealHint={handleRevealHint}
            />
          ) : (
            <p className="empty-state">考试模式不提供提示。</p>
          )}
        </aside>

        <section className="map-panel" aria-label="挑战地图">
          <div className="map-panel-heading">
            <div>
              <h2>{currentTask?.type === "locate" ? "点击地图作答" : "观察地图作答"}</h2>
              <p>短任务、强反馈，优先训练薄弱和到期复习区域</p>
            </div>
            <div className="map-tools" aria-label="挑战地图工具">
              <MapFocusToggle
                disabled={!currentRegion || isFinished}
                enabled={mapFocus.autoFocusEnabled}
                onFocusTarget={mapFocus.focusCurrentTarget}
                onShowFullMap={mapFocus.showFullMap}
              />
              {allowLabelToggle ? (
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
              ) : null}
              <div className="zoom-control" aria-label="地图缩放">
                <button disabled={!mapFocus.canZoomOut} onClick={mapFocus.handleZoomOut} type="button">
                  -
                </button>
                <span>{Math.round(mapFocus.mapZoom * 100)}%</span>
                <button disabled={!mapFocus.canZoomIn} onClick={mapFocus.handleZoomIn} type="button">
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
            onRegionClick={currentTask?.type === "locate" ? handleRegionClick : undefined}
            onRegionDoubleClick={currentTask?.type === "locate" ? handleRegionClick : () => undefined}
            regionStatusById={statusById}
            showLabels={allowLabelToggle && showMapLabels && !isFinished}
            wrongTargetId={wrongTargetId}
          />
          {isFinished ? (
            <p className="challenge-finished-note">
              本轮用时 {formatSeconds(Date.now() - startedAt)}，提示 {hintCount} 次。
            </p>
          ) : null}
        </section>
      </section>
    </main>
  );
}
