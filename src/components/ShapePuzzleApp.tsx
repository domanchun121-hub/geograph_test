import { useEffect, useMemo, useState } from "react";
import { StarRating } from "./StarRating";
import {
  calculateStarRating,
  createShapePuzzleQuestions,
  loadAndEnsureMasteryStore,
  recordAndSaveMasteryAnswer,
  saveDailyPracticeSummary,
  getLocalDateKey,
} from "../training";
import type { TrainingMode } from "../types/training";

const PUZZLE_QUESTION_COUNT = 8;

function getPathBounds(paths: string[]) {
  const values = paths
    .join(" ")
    .match(/-?\d+(?:\.\d+)?/g)
    ?.map(Number) ?? [0, 0, 100, 100];
  const xs = values.filter((_, index) => index % 2 === 0);
  const ys = values.filter((_, index) => index % 2 === 1);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return `${minX - 6} ${minY - 6} ${maxX - minX + 12} ${maxY - minY + 12}`;
}

export function ShapePuzzleApp({ mode }: { mode: TrainingMode }) {
  const itemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [masteryStore, setMasteryStore] = useState(() => loadAndEnsureMasteryStore(itemIds));
  const [questions, setQuestions] = useState(() =>
    createShapePuzzleQuestions({
      questionCount: PUZZLE_QUESTION_COUNT,
      regions: mode.regions,
      store: loadAndEnsureMasteryStore(itemIds),
    }),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const currentQuestion = questions[currentIndex] ?? null;
  const isFinished = currentIndex >= questions.length;
  const accuracy = correctCount + wrongCount === 0 ? 0 : correctCount / (correctCount + wrongCount);
  const starRating = calculateStarRating({
    accuracy,
    completed: isFinished && questions.length > 0,
    wrongCount,
  });

  useEffect(() => {
    if (!isFinished || saved) {
      return;
    }

    saveDailyPracticeSummary({
      accuracy,
      averageResponseTimeMs: 0,
      completedAt: new Date().toISOString(),
      completedCount: correctCount,
      date: getLocalDateKey(),
      hintCount: 0,
      id: `puzzle:${getLocalDateKey()}:${questions.map((question) => question.target.id).join("-")}`,
      kind: "puzzle",
      label: "省份轮廓快猜",
      stars: starRating.stars,
      totalCount: questions.length,
      wrongCount,
    });
    setSaved(true);
  }, [accuracy, correctCount, isFinished, questions, saved, starRating.stars, wrongCount]);

  function handleAnswer(answer: string) {
    if (!currentQuestion) {
      return;
    }

    const isCorrect = answer === currentQuestion.target.name;
    setMasteryStore((current) =>
      recordAndSaveMasteryAnswer(current, {
        isCorrect,
        itemId: currentQuestion.target.id,
        questionType: "name",
      }),
    );
    setCorrectCount((current) => current + (isCorrect ? 1 : 0));
    setWrongCount((current) => current + (isCorrect ? 0 : 1));
    setCurrentIndex((current) => current + 1);
  }

  function handleRestart() {
    setQuestions(
      createShapePuzzleQuestions({
        questionCount: PUZZLE_QUESTION_COUNT,
        regions: mode.regions,
        seed: Date.now(),
        store: masteryStore,
      }),
    );
    setCurrentIndex(0);
    setCorrectCount(0);
    setWrongCount(0);
    setSaved(false);
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Puzzle</p>
          <h1>省份轮廓快猜</h1>
        </div>
        <div className="score-card">
          <strong>
            {correctCount} / {questions.length}
          </strong>
          <span>正确</span>
        </div>
        <button className="restart-button" onClick={handleRestart} type="button">
          重新开始
        </button>
      </header>

      <section className="puzzle-layout">
        <section className="puzzle-card">
          {currentQuestion ? (
            <>
              <span>
                第 {currentIndex + 1} / {questions.length} 题
              </span>
              <svg className="shape-preview" role="img" viewBox={getPathBounds(currentQuestion.target.paths)}>
                {currentQuestion.target.paths.map((path, index) => (
                  <path d={path} key={`${currentQuestion.target.id}-${index}`} />
                ))}
              </svg>
              <div className="name-options">
                {currentQuestion.options.map((option) => (
                  <button className="name-option" key={option} onClick={() => handleAnswer(option)} type="button">
                    {option}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <StarRating label={starRating.label} reason={starRating.reason} stars={starRating.stars} />
          )}
        </section>
      </section>
    </main>
  );
}
