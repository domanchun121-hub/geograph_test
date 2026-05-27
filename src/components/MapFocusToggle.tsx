export type MapFocusToggleProps = {
  disabled?: boolean;
  enabled: boolean;
  onFocusTarget: () => void;
  onShowFullMap: () => void;
};

export function MapFocusToggle({
  disabled = false,
  enabled,
  onFocusTarget,
  onShowFullMap,
}: MapFocusToggleProps) {
  const focusActive = enabled && !disabled;

  return (
    <div className="segmented-control" aria-label="地图聚焦模式">
      <button
        aria-pressed={focusActive}
        className={focusActive ? "is-active" : ""}
        disabled={disabled}
        onClick={onFocusTarget}
        type="button"
      >
        聚焦目标
      </button>
      <button
        aria-pressed={!focusActive}
        className={!focusActive ? "is-active" : ""}
        onClick={onShowFullMap}
        type="button"
      >
        全图
      </button>
    </div>
  );
}
