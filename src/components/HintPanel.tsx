import type { TrainingHint } from "../training";

export function HintPanel({
  canRevealMore,
  hints,
  onRevealHint,
}: {
  canRevealMore: boolean;
  hints: TrainingHint[];
  onRevealHint: () => void;
}) {
  return (
    <div className="hint-panel">
      <div className="panel-heading">
        <h2>提示</h2>
        <button disabled={!canRevealMore} onClick={onRevealHint} type="button">
          查看提示
        </button>
      </div>
      {hints.length === 0 ? (
        <p className="empty-state">未使用提示</p>
      ) : (
        <ol className="hint-list">
          {hints.map((hint) => (
            <li key={hint.level}>
              <strong>{hint.label}</strong>
              <span>{hint.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
