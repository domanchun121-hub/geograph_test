import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { MapRegionVector, TrainingModeCopy } from "../types/training";

export function ProvinceTagPanel({
  copy,
  onRegionSelect,
  regions,
  selectedRegionId,
}: {
  copy: TrainingModeCopy;
  onRegionSelect: (regionId: string) => void;
  regions: MapRegionVector[];
  selectedRegionId: string | null;
}) {
  return (
    <aside className="tag-panel" aria-label={copy.pendingPanelLabel}>
      <div className="panel-heading">
        <h2>{copy.pendingPanelTitle}</h2>
        <span>
          {regions.length} {copy.itemCountUnit}
        </span>
      </div>
      <div className="tag-grid">
        {regions.map((region) => (
          <ProvinceTag
            isSelected={selectedRegionId === region.id}
            key={region.id}
            onSelect={onRegionSelect}
            region={region}
          />
        ))}
      </div>
    </aside>
  );
}

function ProvinceTag({
  isSelected,
  onSelect,
  region,
}: {
  isSelected: boolean;
  onSelect: (regionId: string) => void;
  region: MapRegionVector;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: region.id,
  });

  return (
    <button
      ref={setNodeRef}
      className={[
        "province-tag",
        isDragging ? "is-dragging" : "",
        isSelected ? "is-selected" : "",
      ].join(" ")}
      onClick={() => onSelect(region.id)}
      style={{
        transform: CSS.Translate.toString(transform),
      }}
      type="button"
      {...listeners}
      {...attributes}
      data-region-id={region.id}
      data-province-id={region.id}
    >
      {region.name}
    </button>
  );
}
