import { useEffect, useMemo, useState } from "react";
import { useTransientValue } from "../useTransientValue";
import {
  buildLearningStatusById,
  calculateSessionMetrics,
  calculateStarRating,
  createEmptyStreak,
  createQuestionForTask,
  DEFAULT_RETRY_POLICY,
  evaluateAnswer,
  findGeoFeature,
  getHintsForTask,
  getLocalDateKey,
  getMapRegionForFeature,
  getTaskTypeLabel,
  loadAndEnsureMasteryStore,
  recordAndSaveMasteryAnswer,
  requeueTaskAfterGap,
  saveDailyPracticeSummary,
  updateStreak,
  updateTaskProgress,
} from "../../training";
import type {
  AnswerResult,
  GeoContentPackage,
  PracticeSummaryKind,
  PracticeTask,
  QuestionAnswer,
  RetryPolicy,
  StreakState,
  TaskProgress,
} from "../../training";
import type { MapRegionVector } from "../../types/training";

const WRONG_TARGET_HIGHLIGHT_MS = 900;

export type PracticeSessionFeedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

export type UsePracticeSessionOptions = {
  allowHints: boolean;
  contentPackage: GeoContentPackage;
  kind: PracticeSummaryKind;
  queue: PracticeTask[];
  revealAnswerAfterEachQuestion?: boolean;
  retryPolicy?: RetryPolicy;
  sessionId: string;
  showLabelsInitially?: boolean;
  timeLimitSeconds?: number;
  title: string;
};

export function usePracticeSession({
  allowHints,
  contentPackage,
  kind,
  queue,
  revealAnswerAfterEachQuestion = true,
  retryPolicy = DEFAULT_RETRY_POLICY,
  sessionId,
  showLabelsInitially = false,
  timeLimitSeconds,
  title,
}: UsePracticeSessionOptions) {
  const mode = contentPackage.mode;
  const masteryItemIds = useMemo(
    () => contentPackage.layers.flatMap((layer) => layer.features.map((feature) => feature.id)),
    [contentPackage.layers],
  );
  const originalTaskIds = useMemo(
    () => queue.map((task) => task.originTaskId ?? task.id),
    [queue],
  );
  const [taskQueue, setTaskQueue] = useState(() => queue);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(masteryItemIds));
  const [currentAttemptCount, setCurrentAttemptCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [feedback, setFeedback] = useState<PracticeSessionFeedback>({
    type: "idle",
    text: allowHints ? "点击地图作答；卡住时可以使用提示，但会影响星级。" : "考试模式不提供提示，完成后统一看报告。",
  });
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [hintCount, setHintCount] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [questionStartedAt, setQuestionStartedAt] = useState(() => performance.now());
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [showMapLabels, setShowMapLabels] = useState(showLabelsInitially);
  const [startedAt] = useState(() => Date.now());
  const [streak, setStreak] = useState<StreakState>(() => createEmptyStreak());
  const [summarySaved, setSummarySaved] = useState(false);
  const [taskProgresses, setTaskProgresses] = useState<Record<string, TaskProgress>>({});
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
  const completedIdSet = useMemo(() => new Set(completedIds), [completedIds]);
  const statusById = useMemo(
    () => buildLearningStatusById(masteryStore, masteryItemIds),
    [masteryItemIds, masteryStore],
  );
  const allHints = currentTask ? getHintsForTask(contentPackage, currentTask) : [];
  const visibleHints = allHints.slice(0, hintLevel);
  const metrics = useMemo(
    () => calculateSessionMetrics(originalTaskIds, taskProgresses),
    [originalTaskIds, taskProgresses],
  );
  const averageResponseTimeMs =
    results.length === 0
      ? 0
      : results.reduce((sum, result) => sum + (result.responseTimeMs ?? 0), 0) / results.length;
  const isTimeUp = timeRemaining !== null && timeRemaining <= 0;
  const isFinished = taskQueue.length === 0 || currentIndex >= taskQueue.length || isTimeUp;
  const starRating = calculateStarRating({
    accuracy: metrics.finalMasteryRate,
    averageResponseTimeMs,
    completed: isFinished && results.length > 0,
    hintCount,
    wrongCount: metrics.wrongAttemptCount,
  });

  useEffect(() => {
    setTaskQueue(queue);
    setCurrentIndex(0);
    setCurrentAttemptCount(0);
    setCompletedIds([]);
    setHintCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
    setResults([]);
    setShowMapLabels(showLabelsInitially);
    setStreak(createEmptyStreak());
    setSummarySaved(false);
    setTaskProgresses({});
    setTimeRemaining(timeLimitSeconds ?? null);
    clearWrongTarget();
  }, [clearWrongTarget, queue, sessionId, showLabelsInitially, timeLimitSeconds]);

  useEffect(() => {
    setCurrentAttemptCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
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
      accuracy: metrics.finalMasteryRate,
      averageResponseTimeMs,
      completedAt: new Date().toISOString(),
      completedCount: metrics.finalMasteredCount,
      date: getLocalDateKey(),
      hintCount,
      id: `${kind}:${sessionId}:${getLocalDateKey()}`,
      kind,
      label: title,
      stars: starRating.stars,
      totalCount: metrics.originalTaskCount,
      wrongCount: metrics.wrongAttemptCount,
    });
    setSummarySaved(true);
  }, [
    averageResponseTimeMs,
    hintCount,
    isFinished,
    kind,
    metrics.finalMasteredCount,
    metrics.finalMasteryRate,
    metrics.originalTaskCount,
    metrics.wrongAttemptCount,
    sessionId,
    starRating.stars,
    summarySaved,
    title,
  ]);

  function submitAnswer(answer: QuestionAnswer) {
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
    const originTaskId = currentTask.originTaskId ?? currentTask.id;
    const willRetryImmediately = !result.isCorrect && attemptNumber < retryPolicy.maxAttemptsPerTask;
    const willRequeue =
      !result.isCorrect &&
      !willRetryImmediately &&
      (currentTask.retryCount ?? 0) < retryPolicy.maxRequeuesPerTask;

    if (answer.type === "locate" && !result.isCorrect) {
      showWrongTarget(answer.regionId);
    }

    setResults((current) => [...current, result]);
    setStreak(nextStreak);
    setTaskProgresses((current) =>
      updateTaskProgress(current, {
        isCorrect: result.isCorrect,
        originTaskId,
        requeued: willRequeue,
      }),
    );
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

    if (willRetryImmediately) {
      setCurrentAttemptCount(attemptNumber);
      setFeedback({
        type: "error",
        text: createFeedbackText(result.isCorrect, currentTask, currentRegion, answer, nextStreak, true),
      });
      setQuestionStartedAt(performance.now());
      return;
    }

    if (willRequeue) {
      setTaskQueue((current) =>
        requeueTaskAfterGap(
          current,
          currentTask,
          currentIndex,
          retryPolicy.requeueAfter,
          retryPolicy.maxRequeuesPerTask,
        ),
      );
    }
    setFeedback({
      type: "error",
      text: createFeedbackText(result.isCorrect, currentTask, currentRegion, answer, nextStreak, false),
    });
    advanceToNextTask();
  }

  function submitMapRegion(regionId: string) {
    if (currentTask?.type !== "locate") {
      return;
    }

    submitAnswer({
      type: "locate",
      regionId,
    });
  }

  function revealHint() {
    if (!allowHints || !currentTask || hintLevel >= allHints.length) {
      return;
    }

    setHintLevel((current) => current + 1);
    setHintCount((current) => current + 1);
  }

  function advanceToNextTask() {
    setCurrentIndex((current) => current + 1);
    setCurrentAttemptCount(0);
    setHintLevel(0);
    setQuestionStartedAt(performance.now());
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

    const targetName = currentFeature?.name ?? targetRegion?.name ?? task.targetId;

    if (!isCorrect) {
      const retryText = willRetryImmediately ? "再试一次。" : "已加入稍后复现。";

      if (task.type === "locate" && answer.type === "locate") {
        const clickedRegion = mode.regions.find((region) => region.id === answer.regionId);
        return `点到了 ${clickedRegion?.name ?? "未知区域"}，目标是 ${targetName}。${retryText}`;
      }

      if (task.type === "name" && answer.type === "name") {
        return `选择了 ${answer.value || "空答案"}，高亮区域还需要再认。${retryText}`;
      }

      return `${targetName} 的${getTaskTypeLabel(contentPackage, task)}还需要再练。${retryText}`;
    }

    const correctText = `${targetName} ${getTaskTypeLabel(contentPackage, task)}正确`;

    if (nextStreak.lastMilestone === nextStreak.current) {
      return `${correctText}，已连对 ${nextStreak.current} 题。`;
    }

    return `${correctText}。`;
  }

  return {
    allHints,
    averageResponseTimeMs,
    completedIdSet,
    contentPackage,
    currentFeature,
    currentIndex,
    currentQuestion,
    currentRegion,
    currentTask,
    feedback,
    hintCount,
    isFinished,
    metrics,
    mode,
    originalTaskCount: originalTaskIds.length,
    revealHint,
    setShowMapLabels,
    showMapLabels,
    starRating,
    startedAt,
    statusById,
    streak,
    submitAnswer,
    submitMapRegion,
    taskQueue,
    timeRemaining,
    visibleHints,
    wrongTargetId,
  };
}
