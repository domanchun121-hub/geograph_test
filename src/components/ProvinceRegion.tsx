import { useDroppable } from "@dnd-kit/core";
import type { MapLearningStatus } from "../training/weakness";
import type { MapRegionVector, TrainingMode } from "../types/training";

export function ProvinceRegion({
  activeRegionId,
  completedIds,
  hoveredRegionId,
  learningStatus,
  mode,
  onClick,
  onDoubleClick,
  region,
  showLabel,
  wrongTargetId,
}: {
  activeRegionId?: string | null;
  completedIds: Set<string>;
  hoveredRegionId: string | null;
  learningStatus?: MapLearningStatus;
  mode: TrainingMode;
  onClick?: (regionId: string) => void;
  onDoubleClick: (regionId: string) => void;
  region: MapRegionVector;
  showLabel: boolean;
  wrongTargetId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: region.id,
  });
  const setRegionRef = (node: SVGGElement | null) => {
    setNodeRef(node as unknown as HTMLElement | null);
  };
  const isCompleted = completedIds.has(region.id);
  const isActive = activeRegionId === region.id;
  const isHovered = hoveredRegionId === region.id || isOver;
  const isWrong = wrongTargetId === region.id;
  const isSmallLabel = region.name.length > 2;

  return (
    <g
      ref={setRegionRef}
      aria-label={mode.copy.regionDropLabel(region)}
      className={[
        "map-region",
        isActive ? "is-active-target" : "",
        isCompleted ? "is-completed" : "",
        isHovered ? "is-hovered" : "",
        isWrong ? "is-wrong" : "",
        learningStatus ? `status-${learningStatus}` : "",
      ].join(" ")}
      data-region-id={region.id}
      data-province-id={region.id}
      data-map-region-id={region.id}
      data-map-province-id={region.id}
      onClick={() => onClick?.(region.id)}
      onDoubleClick={() => onDoubleClick(region.id)}
      role="button"
    >
      {region.paths.map((path, index) => (
        <path
          d={path}
          data-region-id={region.id}
          data-province-id={region.id}
          data-map-region-id={region.id}
          data-map-province-id={region.id}
          key={`${region.id}-${index}`}
        />
      ))}
      {showLabel ? (
        <text
          dominantBaseline="middle"
          fontSize={isSmallLabel ? 13 : 15}
          textAnchor="middle"
          x={region.label.x}
          y={region.label.y}
        >
          {region.name}
        </text>
      ) : null}
    </g>
  );
}
