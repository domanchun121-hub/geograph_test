export type TaskProgress = {
  attempts: number;
  finalCorrect?: boolean;
  firstAttemptCorrect?: boolean;
  originTaskId: string;
  requeued: boolean;
  wrongAttempts: number;
};

export type SessionMetrics = {
  correctedTaskCount: number;
  finalMasteredCount: number;
  finalMasteryRate: number;
  firstAttemptAccuracy: number;
  firstAttemptCorrectCount: number;
  originalTaskCount: number;
  totalAttempts: number;
  unresolvedTaskCount: number;
  wrongAttemptCount: number;
};

export function calculateSessionMetrics(
  originalTaskIds: string[],
  taskProgresses: Record<string, TaskProgress>,
): SessionMetrics {
  const uniqueOriginalTaskIds = Array.from(new Set(originalTaskIds));
  const progresses = uniqueOriginalTaskIds
    .map((taskId) => taskProgresses[taskId])
    .filter((progress): progress is TaskProgress => Boolean(progress));
  const firstAttemptedProgresses = progresses.filter((progress) => progress.firstAttemptCorrect !== undefined);
  const firstAttemptCorrectCount = firstAttemptedProgresses.filter(
    (progress) => progress.firstAttemptCorrect,
  ).length;
  const finalMasteredCount = progresses.filter((progress) => progress.finalCorrect).length;
  const correctedTaskCount = progresses.filter(
    (progress) => progress.firstAttemptCorrect === false && progress.finalCorrect === true,
  ).length;
  const unresolvedTaskCount = progresses.filter((progress) => progress.finalCorrect === false).length;
  const totalAttempts = progresses.reduce((sum, progress) => sum + progress.attempts, 0);
  const wrongAttemptCount = progresses.reduce((sum, progress) => sum + progress.wrongAttempts, 0);

  return {
    correctedTaskCount,
    finalMasteredCount,
    finalMasteryRate: ratio(finalMasteredCount, uniqueOriginalTaskIds.length),
    firstAttemptAccuracy: ratio(firstAttemptCorrectCount, firstAttemptedProgresses.length),
    firstAttemptCorrectCount,
    originalTaskCount: uniqueOriginalTaskIds.length,
    totalAttempts,
    unresolvedTaskCount,
    wrongAttemptCount,
  };
}

export function updateTaskProgress(
  taskProgresses: Record<string, TaskProgress>,
  input: {
    isCorrect: boolean;
    originTaskId: string;
    requeued?: boolean;
  },
) {
  const previousProgress = taskProgresses[input.originTaskId];
  const nextProgress: TaskProgress = {
    attempts: (previousProgress?.attempts ?? 0) + 1,
    finalCorrect: input.isCorrect ? true : (previousProgress?.finalCorrect ?? false),
    firstAttemptCorrect: previousProgress?.firstAttemptCorrect ?? input.isCorrect,
    originTaskId: input.originTaskId,
    requeued: previousProgress?.requeued || Boolean(input.requeued),
    wrongAttempts: (previousProgress?.wrongAttempts ?? 0) + (input.isCorrect ? 0 : 1),
  };

  return {
    ...taskProgresses,
    [input.originTaskId]: nextProgress,
  };
}

function ratio(numerator: number, denominator: number) {
  if (denominator <= 0) {
    return 0;
  }

  return numerator / denominator;
}
