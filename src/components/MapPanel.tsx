import { ChinaMap } from "./ChinaMap";
import { MapFocusToggle, type MapFocusToggleProps } from "./MapFocusToggle";
import type { TrainingMode } from "../types/training";

export function MapPanel({
  activeRegionId,
  canZoomIn,
  canZoomOut,
  completedIds,
  focusRegionId,
  hoveredRegionId,
  mapZoom,
  mapFocusControl,
  mode,
  onHideLabels,
  onRegionClick,
  onRegionDoubleClick,
  onShowLabels,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  showMapLabels,
  wrongTargetId,
}: {
  activeRegionId?: string | null;
  canZoomIn: boolean;
  canZoomOut: boolean;
  completedIds: Set<string>;
  focusRegionId?: string | null;
  hoveredRegionId: string | null;
  mapZoom: number;
  mapFocusControl?: MapFocusToggleProps;
  mode: TrainingMode;
  onHideLabels: () => void;
  onRegionClick?: (regionId: string) => void;
  onRegionDoubleClick: (regionId: string) => void;
  onShowLabels: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  showMapLabels: boolean;
  wrongTargetId: string | null;
}) {
  const copy = mode.copy;

  return (
    <section className="map-panel" aria-label={copy.mapPanelLabel}>
      <div className="map-panel-heading">
        <div>
          <h2>{copy.mapTitle}</h2>
          <p>{copy.mapSubtitle}</p>
        </div>
        <div className="map-tools" aria-label={copy.mapToolsLabel}>
          {mapFocusControl ? <MapFocusToggle {...mapFocusControl} /> : null}
          <div className="segmented-control" aria-label={copy.labelToggleLabel}>
            <button
              className={showMapLabels ? "is-active" : ""}
              onClick={onShowLabels}
              type="button"
            >
              {copy.showLabelsLabel}
            </button>
            <button
              className={!showMapLabels ? "is-active" : ""}
              onClick={onHideLabels}
              type="button"
            >
              {copy.hideLabelsLabel}
            </button>
          </div>
          <div className="zoom-control" aria-label={copy.zoomLabel}>
            <button
              aria-label={copy.zoomOutLabel}
              disabled={!canZoomOut}
              onClick={onZoomOut}
              title={copy.zoomOutLabel}
              type="button"
            >
              -
            </button>
            <span>{Math.round(mapZoom * 100)}%</span>
            <button
              aria-label={copy.zoomInLabel}
              disabled={!canZoomIn}
              onClick={onZoomIn}
              title={copy.zoomInLabel}
              type="button"
            >
              +
            </button>
            <button onClick={onZoomReset} type="button">
              {copy.zoomResetLabel}
            </button>
          </div>
        </div>
      </div>
      <div className="map-legend" aria-label={copy.legendLabel}>
        <span className="legend-item legend-pending">{copy.pendingLegendLabel}</span>
        <span className="legend-item legend-correct">{copy.correctLegendLabel}</span>
        <span className="legend-item legend-wrong">{copy.wrongLegendLabel}</span>
      </div>
      <ChinaMap
        activeRegionId={activeRegionId}
        completedIds={completedIds}
        focusRegionId={focusRegionId}
        hoveredRegionId={hoveredRegionId}
        mapZoom={mapZoom}
        mode={mode}
        onRegionClick={onRegionClick}
        onRegionDoubleClick={onRegionDoubleClick}
        showLabels={showMapLabels}
        wrongTargetId={wrongTargetId}
      />
    </section>
  );
}
