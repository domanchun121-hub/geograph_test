import { useCallback, useEffect, useState } from "react";
import type { Feedback, Mistake, PracticeState, TrainingMode } from "../types/training";

const FEEDBACK_TYPES: Feedback["type"][] = ["idle", "success", "error", "info"];

export function createInitialPracticeState(mode: TrainingMode): PracticeState {
  return {
    completedIds: [],
    mistakes: [],
    feedback: { type: "idle", text: mode.copy.feedback.initial },
  };
}

export function loadPracticeState(mode: TrainingMode): PracticeState {
  const initialState = createInitialPracticeState(mode);

  try {
    const rawValue = window.localStorage.getItem(mode.storageKey);

    if (!rawValue) {
      return initialState;
    }

    const parsed = JSON.parse(rawValue) as Partial<PracticeState>;
    const validIds = new Set(mode.regions.map((region) => region.id));
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is string => typeof id === "string" && validIds.has(id))
      : [];
    const mistakes = Array.isArray(parsed.mistakes)
      ? parsed.mistakes.map(normalizeMistake).filter((mistake): mistake is Mistake => Boolean(mistake))
      : [];

    return {
      completedIds,
      mistakes,
      feedback: normalizeFeedback(parsed.feedback, initialState.feedback),
    };
  } catch {
    return initialState;
  }
}

export function usePracticeState(mode: TrainingMode) {
  const [practiceState, setPracticeState] = useState<PracticeState>(() => loadPracticeState(mode));

  useEffect(() => {
    setPracticeState(loadPracticeState(mode));
  }, [mode.copy.feedback.initial, mode.regions, mode.storageKey]);

  useEffect(() => {
    window.localStorage.setItem(mode.storageKey, JSON.stringify(practiceState));
  }, [mode.storageKey, practiceState]);

  const resetPracticeState = useCallback(() => {
    window.localStorage.removeItem(mode.storageKey);
    setPracticeState(createInitialPracticeState(mode));
  }, [mode]);

  return {
    practiceState,
    resetPracticeState,
    setPracticeState,
  };
}

function normalizeFeedback(value: unknown, fallback: Feedback): Feedback {
  if (!value || typeof value !== "object") {
    return fallback;
  }

  const feedback = value as Partial<Feedback>;

  if (!isFeedbackType(feedback.type) || typeof feedback.text !== "string") {
    return fallback;
  }

  return {
    type: feedback.type,
    text: feedback.text,
  };
}

function isFeedbackType(value: unknown): value is Feedback["type"] {
  return FEEDBACK_TYPES.includes(value as Feedback["type"]);
}

function normalizeMistake(value: unknown): Mistake | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const storedMistake = value as Partial<Mistake> & {
    provinceId?: unknown;
    provinceName?: unknown;
  };
  const regionId =
    typeof storedMistake.regionId === "string"
      ? storedMistake.regionId
      : typeof storedMistake.provinceId === "string"
        ? storedMistake.provinceId
        : null;
  const regionName =
    typeof storedMistake.regionName === "string"
      ? storedMistake.regionName
      : typeof storedMistake.provinceName === "string"
        ? storedMistake.provinceName
        : null;

  if (!regionId || !regionName || typeof storedMistake.droppedOn !== "string") {
    return null;
  }

  return {
    regionId,
    regionName,
    droppedOn: storedMistake.droppedOn,
  };
}
