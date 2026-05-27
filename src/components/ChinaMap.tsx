import { useEffect, useRef } from "react";
import { ProvinceRegion } from "./ProvinceRegion";
import { getSvgPathBounds } from "../training";
import type { MapLearningStatus } from "../training/weakness";
import type { TrainingMode } from "../types/training";

export function ChinaMap({
  activeRegionId,
  completedIds,
  focusRegionId,
  hoveredRegionId,
  mapZoom,
  mode,
  onRegionClick,
  onRegionDoubleClick,
  regionStatusById,
  showLabels,
  wrongTargetId,
}: {
  activeRegionId?: string | null;
  completedIds: Set<string>;
  focusRegionId?: string | null;
  hoveredRegionId: string | null;
  mapZoom: number;
  mode: TrainingMode;
  onRegionClick?: (regionId: string) => void;
  onRegionDoubleClick: (regionId: string) => void;
  regionStatusById?: Record<string, MapLearningStatus>;
  showLabels: boolean;
  wrongTargetId: string | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!focusRegionId) {
      return;
    }

    const focusedRegion = mode.regions.find((region) => region.id === focusRegionId);
    const bounds = focusedRegion ? getSvgPathBounds(focusedRegion.paths) : null;

    if (!bounds) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      const svg = svgRef.current;

      if (!container || !svg) {
        return;
      }

      const svgRect = svg.getBoundingClientRect();
      const centerLeft = (bounds.centerX / mode.map.viewBoxWidth) * svgRect.width;
      const centerTop = (bounds.centerY / mode.map.viewBoxHeight) * svgRect.height;

      container.scrollTo({
        behavior: "smooth",
        left: Math.max(0, centerLeft - container.clientWidth / 2),
        top: Math.max(0, centerTop - container.clientHeight / 2),
      });
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [focusRegionId, mapZoom, mode.map.viewBoxHeight, mode.map.viewBoxWidth, mode.regions]);

  return (
    <div className="china-map" ref={containerRef}>
      <svg
        aria-label={mode.copy.mapSvgLabel}
        className="map-svg"
        preserveAspectRatio="xMidYMid meet"
        ref={svgRef}
        style={{ width: `${mapZoom * 100}%` }}
        viewBox={`0 0 ${mode.map.viewBoxWidth} ${mode.map.viewBoxHeight}`}
        role="img"
      >
        <g className="map-decoration" aria-hidden="true">
          {mode.map.decorationPaths.map((path) => (
            <path d={path} key={path} />
          ))}
        </g>
        {mode.regions.map((region) => (
          <ProvinceRegion
            activeRegionId={activeRegionId}
            completedIds={completedIds}
            hoveredRegionId={hoveredRegionId}
            key={region.id}
            mode={mode}
            onClick={onRegionClick}
            onDoubleClick={onRegionDoubleClick}
            learningStatus={regionStatusById?.[region.id]}
            region={region}
            showLabel={showLabels}
            wrongTargetId={wrongTargetId}
          />
        ))}
      </svg>
    </div>
  );
}
