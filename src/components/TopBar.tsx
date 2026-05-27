import type { TrainingModeCopy } from "../types/training";

export function TopBar({
  copy,
  onRestart,
  score,
  totalCount,
}: {
  copy: TrainingModeCopy;
  onRestart: () => void;
  score: number;
  totalCount: number;
}) {
  return (
    <header className="top-bar">
      <div>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
      </div>
      <div className="score-card" aria-label="当前分数">
        <strong>
          {score} / {totalCount}
        </strong>
        <span>{copy.scoreLabel}</span>
      </div>
      <button className="restart-button" type="button" onClick={onRestart}>
        {copy.restartLabel}
      </button>
    </header>
  );
}
