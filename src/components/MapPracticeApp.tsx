import { useEffect, useMemo, useState } from "react";
import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { FeedbackPanel } from "./FeedbackPanel";
import { MapPanel } from "./MapPanel";
import { ProvinceTagPanel } from "./ProvinceTagPanel";
import { TopBar } from "./TopBar";
import { useMapAutoFocus } from "./useMapAutoFocus";
import { usePracticeState } from "../hooks/usePracticeState";
import type { TrainingMode } from "../types/training";

const MAP_REGION_SELECTOR = "[data-map-region-id], [data-map-province-id]";
const MIN_MAP_ZOOM = 1;
const MAX_MAP_ZOOM = 2.4;
const MAP_ZOOM_STEP = 0.2;
const WRONG_TARGET_HIGHLIGHT_MS = 900;
const MAX_MISTAKE_COUNT = 10;

const regionPathCollisionDetection: CollisionDetection = ({ droppableContainers, pointerCoordinates }) => {
  if (!pointerCoordinates) {
    return [];
  }

  const regionId = getMapRegionIdFromPoint(pointerCoordinates.x, pointerCoordinates.y);

  if (!regionId) {
    return [];
  }

  const droppableContainer = droppableContainers.find((container) => container.id === regionId);

  return droppableContainer ? [{ id: droppableContainer.id }] : [];
};

function getMapRegionIdFromPoint(x: number, y: number) {
  const elements = document.elementsFromPoint(x, y);

  for (const element of elements) {
    const regionElement = element.closest(MAP_REGION_SELECTOR);
    const regionId =
      regionElement?.getAttribute("data-map-region-id") ??
      regionElement?.getAttribute("data-map-province-id");

    if (regionId) {
      return regionId;
    }
  }

  return null;
}

export function MapPracticeApp({ mode }: { mode: TrainingMode }) {
  const { practiceState, resetPracticeState, setPracticeState } = usePracticeState(mode);
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [wrongTargetId, setWrongTargetId] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [showMapLabels, setShowMapLabels] = useState(true);

  const regionById = useMemo(
    () => new Map(mode.regions.map((region) => [region.id, region])),
    [mode.regions],
  );
  const selectedRegion = selectedRegionId ? regionById.get(selectedRegionId) ?? null : null;
  const mapFocus = useMapAutoFocus({
    map: mode.map,
    maxZoom: MAX_MAP_ZOOM,
    minZoom: MIN_MAP_ZOOM,
    targetRegion: selectedRegion,
    zoomStep: MAP_ZOOM_STEP,
  });
  const completedIdSet = useMemo(() => new Set(practiceState.completedIds), [practiceState.completedIds]);
  const remainingRegions = mode.regions.filter((region) => !completedIdSet.has(region.id));
  const score = practiceState.completedIds.length;
  const copy = mode.copy;

  useEffect(() => {
    setHoveredRegionId(null);
    setWrongTargetId(null);
    setSelectedRegionId(null);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
    setShowMapLabels(true);
  }, [mode.id]);

  useEffect(() => {
    if (!wrongTargetId) {
      return;
    }

    const timeoutId = window.setTimeout(() => setWrongTargetId(null), WRONG_TARGET_HIGHLIGHT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [wrongTargetId]);

  function evaluatePlacement(activeId: string, targetId: string | null) {
    const activeRegion = regionById.get(activeId);
    const targetRegion = targetId ? regionById.get(targetId) : undefined;

    if (!activeRegion) {
      return;
    }

    if (!targetRegion) {
      setPracticeState((current) => ({
        ...current,
        feedback: { type: "info", text: copy.feedback.missingTarget(activeRegion) },
      }));
      return;
    }

    if (activeId === targetId) {
      setPracticeState((current) => {
        const completedIds = Array.from(new Set([...current.completedIds, activeId]));
        const isFinished = completedIds.length === mode.regions.length;

        return {
          ...current,
          completedIds,
          feedback: {
            type: "success",
            text: isFinished
              ? copy.feedback.finished(completedIds.length, mode.regions.length)
              : copy.feedback.correct(activeRegion),
          },
        };
      });
      setSelectedRegionId(null);
      return;
    }

    setWrongTargetId(targetId);
    setPracticeState((current) => ({
      ...current,
      mistakes: [
        {
          regionId: activeRegion.id,
          regionName: activeRegion.name,
          droppedOn: targetRegion.name,
        },
        ...current.mistakes,
      ].slice(0, MAX_MISTAKE_COUNT),
      feedback: { type: "error", text: copy.feedback.incorrect(activeRegion, targetRegion) },
    }));
  }

  function handleDragStart(event: DragStartEvent) {
    setSelectedRegionId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    setHoveredRegionId(event.over ? String(event.over.id) : null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setHoveredRegionId(null);

    const activeId = String(event.active.id);
    const targetId = event.over ? String(event.over.id) : null;
    evaluatePlacement(activeId, targetId);
  }

  function handleRegionSelect(regionId: string) {
    const region = regionById.get(regionId);

    if (!region) {
      return;
    }

    setSelectedRegionId(regionId);
    setPracticeState((current) => ({
      ...current,
      feedback: { type: "info", text: copy.feedback.selected(region) },
    }));
  }

  function handleRegionDoubleClick(targetRegionId: string) {
    if (!selectedRegionId) {
      setPracticeState((current) => ({
        ...current,
        feedback: { type: "info", text: copy.feedback.noSelection },
      }));
      return;
    }

    evaluatePlacement(selectedRegionId, targetRegionId);
  }

  function handleRestart() {
    resetPracticeState();
    setHoveredRegionId(null);
    setWrongTargetId(null);
    setSelectedRegionId(null);
    mapFocus.resetMapZoom();
    mapFocus.setAutoFocusEnabled(true);
  }

  return (
    <DndContext
      collisionDetection={regionPathCollisionDetection}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragStart={handleDragStart}
    >
      <main className="app-shell">
        <TopBar copy={copy} onRestart={handleRestart} score={score} totalCount={mode.regions.length} />

        <section className="practice-layout">
          <ProvinceTagPanel
            copy={copy}
            onRegionSelect={handleRegionSelect}
            regions={remainingRegions}
            selectedRegionId={selectedRegionId}
          />

          <MapPanel
            canZoomIn={mapFocus.canZoomIn}
            canZoomOut={mapFocus.canZoomOut}
            completedIds={completedIdSet}
            focusRegionId={mapFocus.focusRegionId}
            hoveredRegionId={hoveredRegionId}
            mapFocusControl={{
              disabled: !selectedRegion,
              enabled: mapFocus.autoFocusEnabled,
              onFocusTarget: mapFocus.focusCurrentTarget,
              onShowFullMap: mapFocus.showFullMap,
            }}
            mapZoom={mapFocus.mapZoom}
            mode={mode}
            onHideLabels={() => setShowMapLabels(false)}
            onRegionDoubleClick={handleRegionDoubleClick}
            onShowLabels={() => setShowMapLabels(true)}
            onZoomIn={mapFocus.handleZoomIn}
            onZoomOut={mapFocus.handleZoomOut}
            onZoomReset={mapFocus.resetMapZoom}
            showMapLabels={showMapLabels}
            wrongTargetId={wrongTargetId}
          />

          <FeedbackPanel copy={copy} practiceState={practiceState} />
        </section>
      </main>
    </DndContext>
  );
}
