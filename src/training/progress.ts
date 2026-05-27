export const DAILY_PROGRESS_STORAGE_KEY = "junior-geography-daily-progress-v1";

export type PracticeSummaryKind = "daily" | "level" | "exam" | "puzzle" | "free";

export type DailyPracticeSummary = {
  accuracy: number;
  averageResponseTimeMs: number;
  completedAt: string;
  completedCount: number;
  date: string;
  hintCount: number;
  id: string;
  kind: PracticeSummaryKind;
  label: string;
  stars: number;
  totalCount: number;
  wrongCount: number;
};

export type ProgressComparison = {
  accuracyDelta: number | null;
  previous?: DailyPracticeSummary;
  today?: DailyPracticeSummary;
};

const MAX_DAILY_SUMMARIES = 120;

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function loadDailyPracticeSummaries(): DailyPracticeSummary[] {
  const storage = getLocalStorage();

  if (!storage) {
    return [];
  }

  try {
    const rawValue = storage.getItem(DAILY_PROGRESS_STORAGE_KEY);
    return rawValue ? normalizeSummaries(JSON.parse(rawValue)) : [];
  } catch {
    return [];
  }
}

export function saveDailyPracticeSummary(summary: DailyPracticeSummary) {
  const summaries = [
    summary,
    ...loadDailyPracticeSummaries().filter((item) => item.id !== summary.id),
  ].slice(0, MAX_DAILY_SUMMARIES);
  const storage = getLocalStorage();

  if (!storage) {
    return summaries;
  }

  try {
    storage.setItem(DAILY_PROGRESS_STORAGE_KEY, JSON.stringify(summaries));
  } catch {
    // Progress summaries are optional; training data is still saved by the mastery store.
  }

  return summaries;
}

export function getDailyProgressComparison(
  summaries = loadDailyPracticeSummaries(),
  todayKey = getLocalDateKey(),
): ProgressComparison {
  const today = summaries.find((summary) => summary.date === todayKey && summary.kind === "daily");
  const previous = summaries.find((summary) => summary.date < todayKey && summary.kind === "daily");

  return {
    accuracyDelta: today && previous ? today.accuracy - previous.accuracy : null,
    previous,
    today,
  };
}

function normalizeSummaries(value: unknown): DailyPracticeSummary[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isDailyPracticeSummary);
}

function isDailyPracticeSummary(value: unknown): value is DailyPracticeSummary {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const summary = value as Partial<DailyPracticeSummary>;
  return (
    typeof summary.id === "string" &&
    typeof summary.date === "string" &&
    typeof summary.kind === "string" &&
    typeof summary.accuracy === "number" &&
    typeof summary.completedAt === "string"
  );
}

function getLocalStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
