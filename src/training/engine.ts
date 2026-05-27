import type {
  AnswerResult,
  CorrectAnswer,
  MasteryRecord,
  MatchPairResult,
  PracticeSession,
  Question,
  QuestionAnswer,
  QuestionType,
  ReviewStatus,
} from "./types";

export type CreatePracticeSessionInput = {
  id: string;
  modeId: string;
  questionIds: string[];
  startedAt?: string;
};

export type UpdateMasteryOptions = {
  answeredAt?: string;
  nextReviewAt?: string;
  now?: string;
};

export type EvaluateAnswerOptions = {
  answeredAt?: string;
  attemptNumber?: number;
  responseTimeMs?: number;
};

const MASTERY_STEP = 0.2;

export function createPracticeSession(input: CreatePracticeSessionInput): PracticeSession {
  return {
    id: input.id,
    modeId: input.modeId,
    questionIds: input.questionIds,
    currentQuestionIndex: 0,
    results: [],
    status: input.questionIds.length === 0 ? "completed" : "active",
    startedAt: input.startedAt,
    completedAt: input.questionIds.length === 0 ? input.startedAt : undefined,
  };
}

export function getCorrectAnswer(question: Question): CorrectAnswer {
  switch (question.type) {
    case "locate":
      return {
        type: "locate",
        regionId: question.targetRegionId,
      };
    case "name":
      return {
        type: "name",
        acceptedAnswers: question.acceptedAnswers,
      };
    case "match":
      return {
        type: "match",
        pairs: Object.fromEntries(
          question.pairs.map((pair) => [pair.promptId, pair.targetRegionId]),
        ),
      };
    case "reasoning":
      return {
        type: "reasoning",
        acceptedAnswers: question.acceptedAnswers,
        explanation: question.explanation,
      };
  }
}

export function evaluateAnswer(
  question: Question,
  submittedAnswer: QuestionAnswer,
  options: string | EvaluateAnswerOptions = {},
): AnswerResult {
  const answerOptions = normalizeEvaluateAnswerOptions(options);
  const correctAnswer = getCorrectAnswer(question);

  if (question.type !== submittedAnswer.type) {
    return {
      questionId: question.id,
      questionType: question.type,
      status: "incorrect",
      isCorrect: false,
      submittedAnswer,
      correctAnswer,
      ...answerOptions,
    };
  }

  if (question.type === "locate" && submittedAnswer.type === "locate") {
    const isCorrect = submittedAnswer.regionId === question.targetRegionId;
    return createAnswerResult(question.id, question.type, submittedAnswer, correctAnswer, isCorrect, answerOptions);
  }

  if (question.type === "name" && submittedAnswer.type === "name") {
    const normalizedSubmitted = normalizeAnswerText(submittedAnswer.value);
    const isCorrect = question.acceptedAnswers.some(
      (answer) => normalizeAnswerText(answer) === normalizedSubmitted,
    );
    return createAnswerResult(question.id, question.type, submittedAnswer, correctAnswer, isCorrect, answerOptions);
  }

  if (question.type === "reasoning" && submittedAnswer.type === "reasoning") {
    const normalizedSubmitted = normalizeAnswerText(submittedAnswer.value);
    const isCorrect = question.acceptedAnswers.some(
      (answer) => normalizeAnswerText(answer) === normalizedSubmitted,
    );
    return createAnswerResult(question.id, question.type, submittedAnswer, correctAnswer, isCorrect, answerOptions);
  }

  if (question.type !== "match" || submittedAnswer.type !== "match") {
    return createAnswerResult(question.id, question.type, submittedAnswer, correctAnswer, false, answerOptions);
  }

  const pairResults = evaluateMatchPairs(question, submittedAnswer);
  const isCorrect = pairResults.every((pairResult) => pairResult.isCorrect);

  return {
    ...createAnswerResult(question.id, question.type, submittedAnswer, correctAnswer, isCorrect, answerOptions),
    matchPairResults: pairResults,
  };
}

export function recordAnswer(
  session: PracticeSession,
  result: AnswerResult,
  completedAt?: string,
): PracticeSession {
  const results = [...session.results, result];
  const currentQuestionIndex = Math.min(results.length, session.questionIds.length);
  const isCompleted = currentQuestionIndex >= session.questionIds.length;

  return {
    ...session,
    currentQuestionIndex,
    results,
    status: isCompleted ? "completed" : "active",
    completedAt: isCompleted ? completedAt : session.completedAt,
  };
}

export function createMasteryRecord(
  subjectId: string,
  questionType: QuestionType,
  now?: string,
): MasteryRecord {
  return {
    subjectId,
    questionType,
    attempts: 0,
    correctCount: 0,
    incorrectCount: 0,
    currentStreak: 0,
    bestStreak: 0,
    masteryScore: 0,
    reviewStatus: "new",
    lastAnsweredAt: now,
  };
}

export function updateMasteryRecord(
  record: MasteryRecord,
  result: AnswerResult,
  options: UpdateMasteryOptions = {},
): MasteryRecord {
  const currentStreak = result.isCorrect ? record.currentStreak + 1 : 0;
  const masteryScore = clampMasteryScore(
    record.masteryScore + (result.isCorrect ? MASTERY_STEP : -MASTERY_STEP),
  );
  const updatedRecord: MasteryRecord = {
    ...record,
    attempts: record.attempts + 1,
    correctCount: record.correctCount + (result.isCorrect ? 1 : 0),
    incorrectCount: record.incorrectCount + (result.isCorrect ? 0 : 1),
    currentStreak,
    bestStreak: Math.max(record.bestStreak, currentStreak),
    masteryScore,
    lastAnsweredAt: options.answeredAt ?? result.answeredAt ?? record.lastAnsweredAt,
    nextReviewAt: options.nextReviewAt ?? record.nextReviewAt,
  };

  return {
    ...updatedRecord,
    reviewStatus: getReviewStatus(updatedRecord, options.now),
  };
}

export function getReviewStatus(record: MasteryRecord, now?: string): ReviewStatus {
  if (record.nextReviewAt && now && record.nextReviewAt <= now) {
    return "due";
  }

  if (record.attempts === 0) {
    return "new";
  }

  if (record.masteryScore >= 0.85 && record.currentStreak >= 3) {
    return "mastered";
  }

  if (record.masteryScore >= 0.5) {
    return "review";
  }

  return "learning";
}

function createAnswerResult(
  questionId: string,
  questionType: QuestionType,
  submittedAnswer: QuestionAnswer,
  correctAnswer: CorrectAnswer,
  isCorrect: boolean,
  options: EvaluateAnswerOptions,
): AnswerResult {
  return {
    questionId,
    questionType,
    status: isCorrect ? "correct" : "incorrect",
    isCorrect,
    submittedAnswer,
    correctAnswer,
    ...options,
  };
}

function normalizeEvaluateAnswerOptions(options: string | EvaluateAnswerOptions): EvaluateAnswerOptions {
  if (typeof options === "string") {
    return {
      answeredAt: options,
    };
  }

  return options;
}

function evaluateMatchPairs(question: Question, submittedAnswer: QuestionAnswer): MatchPairResult[] {
  if (question.type !== "match" || submittedAnswer.type !== "match") {
    return [];
  }

  return question.pairs.map((pair) => {
    const submittedRegionId = submittedAnswer.pairs[pair.promptId];

    return {
      promptId: pair.promptId,
      submittedRegionId,
      expectedRegionId: pair.targetRegionId,
      isCorrect: submittedRegionId === pair.targetRegionId,
    };
  });
}

function normalizeAnswerText(value: string) {
  return value.trim().toLocaleLowerCase("zh-CN");
}

function clampMasteryScore(value: number) {
  return Math.max(0, Math.min(1, Number(value.toFixed(2))));
}
