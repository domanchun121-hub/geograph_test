import type { PracticeState, TrainingModeCopy } from "../types/training";

export function FeedbackPanel({
  copy,
  practiceState,
}: {
  copy: TrainingModeCopy;
  practiceState: PracticeState;
}) {
  return (
    <aside className="feedback-panel" aria-label={copy.feedbackPanelLabel}>
      <div className={`feedback feedback-${practiceState.feedback.type}`}>
        {practiceState.feedback.text}
      </div>
      <div className="panel-heading">
        <h2>{copy.mistakeListTitle}</h2>
        <span>
          {practiceState.mistakes.length} {copy.mistakeCountUnit}
        </span>
      </div>
      {practiceState.mistakes.length === 0 ? (
        <p className="empty-state">{copy.emptyMistakeLabel}</p>
      ) : (
        <ol className="mistake-list">
          {practiceState.mistakes.map((mistake, index) => (
            <li key={`${mistake.regionId}-${mistake.droppedOn}-${index}`}>
              <strong>{mistake.regionName}</strong>
              <span>
                {copy.mistakeDroppedOnLabel}
                {mistake.droppedOn}
              </span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
