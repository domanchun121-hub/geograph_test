export const QUESTION_TYPES = ["locate", "name", "match", "reasoning"] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export type ReviewStatus = "new" | "learning" | "review" | "due" | "mastered";

export type SessionStatus = "active" | "completed";

export type AnswerStatus = "correct" | "incorrect";

export type QuestionDifficulty = 1 | 2 | 3 | 4 | 5;

export type QuestionBase = {
  id: string;
  type: QuestionType;
  prompt: string;
  regionIds: string[];
  difficulty?: QuestionDifficulty;
  examKeywords?: string[];
};

export type LocateQuestion = QuestionBase & {
  type: "locate";
  targetRegionId: string;
  targetName: string;
};

export type NameQuestion = QuestionBase & {
  type: "name";
  targetRegionId: string;
  acceptedAnswers: string[];
  options?: string[];
};

export type MatchPair = {
  promptId: string;
  prompt: string;
  sourceRegionId: string;
  targetRegionId: string;
  targetLabel: string;
};

export type MatchOption = {
  id: string;
  label: string;
};

export type MatchQuestion = QuestionBase & {
  type: "match";
  pairs: MatchPair[];
  options?: MatchOption[];
};

export type ReasoningQuestionFormat = "multiple-choice" | "fill-missing-link";

export type ReasoningChainLinkRole = "cause" | "intermediate" | "effect";

export type ReasoningChainLinkSourceType = "province" | "physical-feature" | "concept";

export type ReasoningChainLink = {
  id: string;
  label: string;
  role: ReasoningChainLinkRole;
  sourceType: ReasoningChainLinkSourceType;
  sourceId?: string;
};

export type ReasoningQuestion = QuestionBase & {
  type: "reasoning";
  format: ReasoningQuestionFormat;
  templateId: string;
  stem: string;
  chain: ReasoningChainLink[];
  acceptedAnswers: string[];
  options: string[];
  explanation: string;
  missingLinkIndex?: number;
};

export type Question = LocateQuestion | NameQuestion | MatchQuestion | ReasoningQuestion;

export type LocateAnswer = {
  type: "locate";
  regionId: string;
};

export type NameAnswer = {
  type: "name";
  value: string;
};

export type MatchAnswer = {
  type: "match";
  pairs: Record<string, string>;
};

export type ReasoningAnswer = {
  type: "reasoning";
  value: string;
};

export type QuestionAnswer = LocateAnswer | NameAnswer | MatchAnswer | ReasoningAnswer;

export type CorrectAnswer =
  | {
      type: "locate";
      regionId: string;
    }
  | {
      type: "name";
      acceptedAnswers: string[];
    }
  | {
      type: "match";
      pairs: Record<string, string>;
    }
  | {
      type: "reasoning";
      acceptedAnswers: string[];
      explanation: string;
    };

export type MatchPairResult = {
  promptId: string;
  submittedRegionId?: string;
  expectedRegionId: string;
  isCorrect: boolean;
};

export type AnswerResult = {
  questionId: string;
  questionType: QuestionType;
  status: AnswerStatus;
  isCorrect: boolean;
  submittedAnswer: QuestionAnswer;
  correctAnswer: CorrectAnswer;
  attemptNumber?: number;
  responseTimeMs?: number;
  answeredAt?: string;
  matchPairResults?: MatchPairResult[];
};

export type PracticeSession = {
  id: string;
  modeId: string;
  questionIds: string[];
  currentQuestionIndex: number;
  results: AnswerResult[];
  status: SessionStatus;
  startedAt?: string;
  completedAt?: string;
};

export type MasteryRecord = {
  subjectId: string;
  questionType: QuestionType;
  attempts: number;
  correctCount: number;
  incorrectCount: number;
  currentStreak: number;
  bestStreak: number;
  masteryScore: number;
  reviewStatus: ReviewStatus;
  lastAnsweredAt?: string;
  nextReviewAt?: string;
};
