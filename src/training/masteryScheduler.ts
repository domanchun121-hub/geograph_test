import { QUESTION_TYPES, type QuestionType } from "./types";

export const MASTERY_STORAGE_KEY = "junior-geography-mastery-scheduler-v1";

export const REVIEW_INTERVALS_MS = [
  0,
  10 * 60 * 1000,
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  14 * 24 * 60 * 60 * 1000,
] as const;

export type MasterySchedulerRecord = {
  itemId: string;
  accuracy: number;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  lastSeenAt: string | null;
  nextReviewAt: string | null;
  strength: number;
  weakQuestionTypes: QuestionType[];
  questionTypeStats: Partial<Record<QuestionType, MasteryQuestionTypeStats>>;
};

export type MasterySchedulerStore = {
  version: 1;
  updatedAt: string | null;
  items: Record<string, MasterySchedulerRecord>;
  recentMistakes: RecentMasteryMistake[];
};

export type MasteryQuestionTypeStats = {
  attempts: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  lastSeenAt: string | null;
};

export type RecentMasteryMistake = {
  itemId: string;
  questionType: QuestionType;
  answeredAt: string;
};

export type MasteryAnswerInput = {
  itemId: string;
  questionType: QuestionType;
  isCorrect: boolean;
  answeredAt?: string;
};

export type MasterySummary = {
  dueCount: number;
  weakCount: number;
  masteredCount: number;
  averageAccuracy: number | null;
};

export type PrioritizeItemsForReviewOptions =
  | Date
  | {
      now?: Date;
      randomSeed?: number | string;
      randomizeWithinPriority?: boolean;
    };

const MAX_STRENGTH = REVIEW_INTERVALS_MS.length - 1;
const MASTERED_STRENGTH = MAX_STRENGTH;
const MAX_RECENT_MISTAKES = 40;

export function createEmptyMasteryStore(): MasterySchedulerStore {
  return {
    version: 1,
    updatedAt: null,
    items: {},
    recentMistakes: [],
  };
}

export function loadMasteryStore(): MasterySchedulerStore {
  const storage = getLocalStorage();

  if (!storage) {
    return createEmptyMasteryStore();
  }

  let rawValue: string | null = null;

  try {
    rawValue = storage.getItem(MASTERY_STORAGE_KEY);
  } catch {
    return createEmptyMasteryStore();
  }

  if (!rawValue) {
    return createEmptyMasteryStore();
  }

  try {
    return normalizeMasteryStore(JSON.parse(rawValue));
  } catch {
    return createEmptyMasteryStore();
  }
}

export function saveMasteryStore(store: MasterySchedulerStore) {
  const storage = getLocalStorage();

  if (!storage) {
    return;
  }

  try {
    storage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage can be unavailable in restrictive browser modes; practice should continue in memory.
  }
}

export function loadAndEnsureMasteryStore(itemIds: string[]) {
  const store = ensureMasteryItems(loadMasteryStore(), itemIds);
  saveMasteryStore(store);
  return store;
}

export function ensureMasteryItems(
  store: MasterySchedulerStore,
  itemIds: string[],
): MasterySchedulerStore {
  const missingItemIds = itemIds.filter((itemId) => !store.items[itemId]);

  if (missingItemIds.length === 0) {
    return store;
  }

  return {
    ...store,
    items: {
      ...store.items,
      ...Object.fromEntries(
        missingItemIds.map((itemId) => [itemId, createEmptyMasteryRecord(itemId)]),
      ),
    },
  };
}

export function recordMasteryAnswer(
  store: MasterySchedulerStore,
  input: MasteryAnswerInput,
): MasterySchedulerStore {
  const answeredAt = input.answeredAt ?? new Date().toISOString();
  const currentRecord = store.items[input.itemId];
  const attempts = (currentRecord?.attempts ?? 0) + 1;
  const correctCount = (currentRecord?.correctCount ?? 0) + (input.isCorrect ? 1 : 0);
  const wrongCount = (currentRecord?.wrongCount ?? 0) + (input.isCorrect ? 0 : 1);
  const strength = input.isCorrect
    ? Math.min((currentRecord?.strength ?? 0) + 1, MAX_STRENGTH)
    : 0;
  const weakQuestionTypes = updateWeakQuestionTypes(
    currentRecord?.weakQuestionTypes ?? [],
    input.questionType,
    input.isCorrect,
  );
  const questionTypeStats = updateQuestionTypeStats(
    currentRecord?.questionTypeStats ?? {},
    input.questionType,
    input.isCorrect,
    answeredAt,
  );
  const nextReviewAt = addMilliseconds(
    answeredAt,
    input.isCorrect ? REVIEW_INTERVALS_MS[strength] : REVIEW_INTERVALS_MS[0],
  );
  const updatedRecord: MasterySchedulerRecord = {
    itemId: input.itemId,
    accuracy: roundAccuracy(correctCount / attempts),
    attempts,
    correctCount,
    wrongCount,
    lastSeenAt: answeredAt,
    nextReviewAt,
    strength,
    weakQuestionTypes,
    questionTypeStats,
  };

  return {
    version: 1,
    updatedAt: answeredAt,
    items: {
      ...store.items,
      [input.itemId]: updatedRecord,
    },
    recentMistakes: updateRecentMistakes(store.recentMistakes ?? [], input, answeredAt),
  };
}

export function recordAndSaveMasteryAnswer(
  store: MasterySchedulerStore,
  input: MasteryAnswerInput,
) {
  const updatedStore = recordMasteryAnswer(store, input);
  saveMasteryStore(updatedStore);
  return updatedStore;
}

export function prioritizeItemsForReview<TItem extends { id: string }>(
  items: TItem[],
  store: MasterySchedulerStore,
  questionType: QuestionType,
  options: PrioritizeItemsForReviewOptions = {},
) {
  const { now, randomSeed, randomizeWithinPriority } = normalizeReviewQueueOptions(options);
  const nowMs = now.getTime();
  const tieBreakIndexes = randomizeWithinPriority
    ? createShuffledIndexMap(
        items.map((item) => item.id),
        randomSeed,
      )
    : createOriginalIndexMap(items);

  return [...items].sort((left, right) => {
    const leftRecord = store.items[left.id];
    const rightRecord = store.items[right.id];
    const leftRank = getPriorityRank(leftRecord, questionType, nowMs);
    const rightRank = getPriorityRank(rightRecord, questionType, nowMs);

    if (leftRank !== rightRank) {
      return leftRank - rightRank;
    }

    return compareRecords(
      leftRecord,
      rightRecord,
      tieBreakIndexes.get(left.id) ?? 0,
      tieBreakIndexes.get(right.id) ?? 0,
    );
  });
}

export function getMasterySummary(
  store: MasterySchedulerStore,
  itemIds: string[],
  now = new Date(),
): MasterySummary {
  const nowMs = now.getTime();
  const records = itemIds.map((itemId) => store.items[itemId]).filter(Boolean);
  const dueCount = records.filter((record) => isReviewDue(record, nowMs)).length;
  const weakCount = records.filter((record) => record.weakQuestionTypes.length > 0).length;
  const masteredCount = records.filter((record) => isMastered(record)).length;
  const averageAccuracy =
    records.length === 0
      ? null
      : roundAccuracy(records.reduce((sum, record) => sum + record.accuracy, 0) / records.length);

  return {
    dueCount,
    weakCount,
    masteredCount,
    averageAccuracy,
  };
}

export function isReviewDue(record: MasterySchedulerRecord, nowMs = Date.now()) {
  if (!record.nextReviewAt) {
    return false;
  }

  return new Date(record.nextReviewAt).getTime() <= nowMs;
}

export function isMastered(record: MasterySchedulerRecord) {
  return record.attempts > 0 && record.strength >= MASTERED_STRENGTH && record.weakQuestionTypes.length === 0;
}

export function getAccuracyByQuestionType(
  store: MasterySchedulerStore,
  itemIds: string[],
): Record<QuestionType, number | null> {
  return QUESTION_TYPES.reduce(
    (accuracyByType, questionType) => ({
      ...accuracyByType,
      [questionType]: getQuestionTypeAccuracy(store, itemIds, questionType),
    }),
    {} as Record<QuestionType, number | null>,
  );
}

export function getRescueItemIds(
  store: MasterySchedulerStore,
  itemIds: string[],
  now = new Date(),
) {
  const itemIdSet = new Set(itemIds);
  const nowMs = now.getTime();
  const recentMistakeIds = (store.recentMistakes ?? [])
    .filter((mistake) => itemIdSet.has(mistake.itemId))
    .map((mistake) => mistake.itemId);
  const weakItemIds = itemIds.filter((itemId) => {
    const record = store.items[itemId];
    return Boolean(record?.weakQuestionTypes.length);
  });
  const dueWeakItemIds = itemIds.filter((itemId) => {
    const record = store.items[itemId];
    return Boolean(record && record.weakQuestionTypes.length > 0 && isReviewDue(record, nowMs));
  });

  return uniqueIds([...dueWeakItemIds, ...recentMistakeIds, ...weakItemIds]);
}

export function getLatestMistakeQuestionType(
  store: MasterySchedulerStore,
  itemId: string,
): QuestionType | null {
  return store.recentMistakes.find((mistake) => mistake.itemId === itemId)?.questionType ?? null;
}

function createEmptyMasteryRecord(itemId: string): MasterySchedulerRecord {
  return {
    itemId,
    accuracy: 0,
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    lastSeenAt: null,
    nextReviewAt: null,
    strength: 0,
    weakQuestionTypes: [],
    questionTypeStats: {},
  };
}

function getPriorityRank(
  record: MasterySchedulerRecord | undefined,
  questionType: QuestionType,
  nowMs: number,
) {
  if (!record) {
    return 3;
  }

  if (isReviewDue(record, nowMs)) {
    return 0;
  }

  if (record.weakQuestionTypes.includes(questionType)) {
    return 1;
  }

  if (record.wrongCount > 0 && record.accuracy < 1) {
    return 2;
  }

  return 4;
}

function compareRecords(
  left: MasterySchedulerRecord | undefined,
  right: MasterySchedulerRecord | undefined,
  leftTieBreakIndex: number,
  rightTieBreakIndex: number,
) {
  if (!left || !right) {
    return leftTieBreakIndex - rightTieBreakIndex;
  }

  const leftReviewTime = getReviewTime(left);
  const rightReviewTime = getReviewTime(right);

  if (leftReviewTime !== rightReviewTime) {
    return leftReviewTime - rightReviewTime;
  }

  if (left.accuracy !== right.accuracy) {
    return left.accuracy - right.accuracy;
  }

  if (left.strength !== right.strength) {
    return left.strength - right.strength;
  }

  return leftTieBreakIndex - rightTieBreakIndex;
}

function normalizeReviewQueueOptions(options: PrioritizeItemsForReviewOptions) {
  if (options instanceof Date) {
    return {
      now: options,
      randomSeed: undefined,
      randomizeWithinPriority: true,
    };
  }

  return {
    now: options.now ?? new Date(),
    randomSeed: options.randomSeed,
    randomizeWithinPriority: options.randomizeWithinPriority ?? true,
  };
}

function createOriginalIndexMap<TItem extends { id: string }>(items: TItem[]) {
  return new Map(items.map((item, index) => [item.id, index]));
}

function createShuffledIndexMap(itemIds: string[], seed: number | string | undefined) {
  const random = seed === undefined ? Math.random : createSeededRandom(String(seed));
  const shuffledIds = shuffle(itemIds, random);
  return new Map(shuffledIds.map((itemId, index) => [itemId, index]));
}

function shuffle<TItem>(items: TItem[], random: () => number) {
  const output = [...items];

  for (let index = output.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [output[index], output[swapIndex]] = [output[swapIndex], output[index]];
  }

  return output;
}

function createSeededRandom(seed: string) {
  let state = createSeedState(seed);

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function createSeedState(seed: string) {
  let hash = 2166136261;

  for (const char of seed) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function updateWeakQuestionTypes(
  currentTypes: QuestionType[],
  questionType: QuestionType,
  isCorrect: boolean,
) {
  if (isCorrect) {
    return currentTypes.filter((currentType) => currentType !== questionType);
  }

  return Array.from(new Set([...currentTypes, questionType]));
}

function updateQuestionTypeStats(
  currentStats: Partial<Record<QuestionType, MasteryQuestionTypeStats>>,
  questionType: QuestionType,
  isCorrect: boolean,
  answeredAt: string,
) {
  const current = currentStats[questionType] ?? createEmptyQuestionTypeStats();
  const attempts = current.attempts + 1;
  const correctCount = current.correctCount + (isCorrect ? 1 : 0);
  const wrongCount = current.wrongCount + (isCorrect ? 0 : 1);

  return {
    ...currentStats,
    [questionType]: {
      attempts,
      correctCount,
      wrongCount,
      accuracy: roundAccuracy(correctCount / attempts),
      lastSeenAt: answeredAt,
    },
  };
}

function updateRecentMistakes(
  currentMistakes: RecentMasteryMistake[],
  input: MasteryAnswerInput,
  answeredAt: string,
) {
  if (input.isCorrect) {
    return currentMistakes.filter(
      (mistake) =>
        !(mistake.itemId === input.itemId && mistake.questionType === input.questionType),
    );
  }

  const nextMistake: RecentMasteryMistake = {
    itemId: input.itemId,
    questionType: input.questionType,
    answeredAt,
  };

  return [
    nextMistake,
    ...currentMistakes.filter(
      (mistake) =>
        !(mistake.itemId === input.itemId && mistake.questionType === input.questionType),
    ),
  ].slice(0, MAX_RECENT_MISTAKES);
}

function createEmptyQuestionTypeStats(): MasteryQuestionTypeStats {
  return {
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    accuracy: 0,
    lastSeenAt: null,
  };
}

function addMilliseconds(isoDate: string, milliseconds: number) {
  return new Date(new Date(isoDate).getTime() + milliseconds).toISOString();
}

function roundAccuracy(value: number) {
  return Number(value.toFixed(2));
}

function normalizeMasteryStore(value: unknown): MasterySchedulerStore {
  if (!isRecord(value)) {
    return createEmptyMasteryStore();
  }

  const rawItems = isRecord(value.items) ? value.items : {};
  const items = Object.fromEntries(
    Object.entries(rawItems)
      .map(([itemId, rawRecord]) => normalizeMasteryRecord(itemId, rawRecord))
      .filter((record): record is [string, MasterySchedulerRecord] => Boolean(record)),
  );

  return {
    version: 1,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : null,
    items,
    recentMistakes: normalizeRecentMistakes(value.recentMistakes),
  };
}

function normalizeMasteryRecord(
  itemId: string,
  value: unknown,
): [string, MasterySchedulerRecord] | null {
  if (!isRecord(value)) {
    return null;
  }

  const attempts = toNonNegativeInteger(value.attempts);
  const correctCount = toNonNegativeInteger(value.correctCount);
  const wrongCount = toNonNegativeInteger(value.wrongCount);
  return [
    itemId,
    {
      itemId,
      accuracy: normalizeAccuracy(value.accuracy, correctCount, attempts),
      attempts,
      correctCount,
      wrongCount,
      lastSeenAt: typeof value.lastSeenAt === "string" ? value.lastSeenAt : null,
      nextReviewAt: typeof value.nextReviewAt === "string" ? value.nextReviewAt : null,
      strength:
        typeof value.strength === "number"
          ? Math.max(0, Math.min(MAX_STRENGTH, Math.round(value.strength)))
          : 0,
      weakQuestionTypes: normalizeQuestionTypes(value.weakQuestionTypes),
      questionTypeStats: normalizeQuestionTypeStats(value.questionTypeStats),
    },
  ];
}

function normalizeQuestionTypeStats(value: unknown): Partial<Record<QuestionType, MasteryQuestionTypeStats>> {
  if (!isRecord(value)) {
    return {};
  }

  return Object.fromEntries(
    QUESTION_TYPES.flatMap((questionType) => {
      const rawStats = value[questionType];

      if (!isRecord(rawStats)) {
        return [];
      }

      const attempts = toNonNegativeInteger(rawStats.attempts);
      const correctCount = toNonNegativeInteger(rawStats.correctCount);
      const wrongCount = toNonNegativeInteger(rawStats.wrongCount);
      const stats: MasteryQuestionTypeStats = {
        attempts,
        correctCount,
        wrongCount,
        accuracy: normalizeAccuracy(rawStats.accuracy, correctCount, attempts),
        lastSeenAt: typeof rawStats.lastSeenAt === "string" ? rawStats.lastSeenAt : null,
      };

      return [[questionType, stats]];
    }),
  );
}

function normalizeRecentMistakes(value: unknown): RecentMasteryMistake[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((mistake): mistake is Record<string, unknown> => isRecord(mistake))
    .map((mistake) => ({
      itemId: typeof mistake.itemId === "string" ? mistake.itemId : "",
      questionType: normalizeQuestionType(mistake.questionType),
      answeredAt: typeof mistake.answeredAt === "string" ? mistake.answeredAt : "",
    }))
    .filter((mistake): mistake is RecentMasteryMistake =>
      Boolean(mistake.itemId && mistake.questionType && mistake.answeredAt),
    )
    .slice(0, MAX_RECENT_MISTAKES);
}

function normalizeQuestionTypes(value: unknown): QuestionType[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isQuestionType);
}

function normalizeQuestionType(value: unknown): QuestionType | null {
  return isQuestionType(value) ? value : null;
}

function isQuestionType(value: unknown): value is QuestionType {
  return typeof value === "string" && (QUESTION_TYPES as readonly string[]).includes(value);
}

function toNonNegativeInteger(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function normalizeAccuracy(value: unknown, correctCount: number, attempts: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(1, roundAccuracy(value)));
  }

  return attempts > 0 ? roundAccuracy(correctCount / attempts) : 0;
}

function getReviewTime(record: MasterySchedulerRecord) {
  return record.nextReviewAt ? new Date(record.nextReviewAt).getTime() : Number.POSITIVE_INFINITY;
}

function getQuestionTypeAccuracy(
  store: MasterySchedulerStore,
  itemIds: string[],
  questionType: QuestionType,
) {
  const totals = itemIds.reduce(
    (current, itemId) => {
      const stats = store.items[itemId]?.questionTypeStats[questionType];

      if (!stats) {
        return current;
      }

      return {
        attempts: current.attempts + stats.attempts,
        correctCount: current.correctCount + stats.correctCount,
      };
    },
    {
      attempts: 0,
      correctCount: 0,
    },
  );

  return totals.attempts > 0 ? roundAccuracy(totals.correctCount / totals.attempts) : null;
}

function uniqueIds(itemIds: string[]) {
  return Array.from(new Set(itemIds));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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
