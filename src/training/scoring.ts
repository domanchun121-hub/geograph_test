export type StarRatingInput = {
  accuracy: number;
  averageResponseTimeMs?: number;
  completed: boolean;
  hintCount?: number;
  wrongCount: number;
};

export type StarRatingResult = {
  stars: 0 | 1 | 2 | 3;
  label: string;
  reason: string;
};

export type StreakState = {
  current: number;
  best: number;
  lastMilestone: number;
};

const STREAK_MILESTONES = [3, 5, 8, 10];

export function createEmptyStreak(): StreakState {
  return {
    current: 0,
    best: 0,
    lastMilestone: 0,
  };
}

export function updateStreak(state: StreakState, isCorrect: boolean): StreakState {
  if (!isCorrect) {
    return {
      ...state,
      current: 0,
      lastMilestone: 0,
    };
  }

  const current = state.current + 1;
  return {
    current,
    best: Math.max(state.best, current),
    lastMilestone: getReachedMilestone(current, state.lastMilestone),
  };
}

export function calculateStarRating({
  accuracy,
  averageResponseTimeMs = 0,
  completed,
  hintCount = 0,
  wrongCount,
}: StarRatingInput): StarRatingResult {
  // Scoring stays centralized so UI modes can change layout without changing reward rules.
  if (!completed) {
    return {
      stars: 0,
      label: "未完成",
      reason: "完成本轮后再计算星级。",
    };
  }

  if (accuracy >= 0.9 && wrongCount <= 1 && hintCount <= 1 && averageResponseTimeMs <= 6500) {
    return {
      stars: 3,
      label: "三星掌握",
      reason: "准确率、速度和提示使用都达标。",
    };
  }

  if (accuracy >= 0.75 && hintCount <= 3) {
    return {
      stars: 2,
      label: "二星稳定",
      reason: "大部分题目已掌握，仍需减少犹豫和提示。",
    };
  }

  if (accuracy > 0) {
    return {
      stars: 1,
      label: "一星完成",
      reason: "本轮已完成，建议进入错题救援。",
    };
  }

  return {
    stars: 0,
    label: "需要重练",
    reason: "本轮尚未形成有效掌握。",
  };
}

export function formatStars(stars: number) {
  return `${"★".repeat(stars)}${"☆".repeat(Math.max(0, 3 - stars))}`;
}

function getReachedMilestone(currentStreak: number, lastMilestone: number) {
  return (
    STREAK_MILESTONES.find((milestone) => currentStreak >= milestone && milestone > lastMilestone) ??
    lastMilestone
  );
}
