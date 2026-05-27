import { useCallback, useEffect, useMemo, useState } from "react";
import { getRecommendedFocusZoom } from "../training";
import type { MapRegionVector, MapVectorData } from "../types/training";

export type UseMapAutoFocusOptions = {
  enabledInitially?: boolean;
  initialZoom?: number;
  map: MapVectorData;
  maxZoom: number;
  minZoom: number;
  targetRegion?: MapRegionVector | null;
  zoomStep: number;
};

export function useMapAutoFocus({
  enabledInitially = true,
  initialZoom = 1,
  map,
  maxZoom,
  minZoom,
  targetRegion,
  zoomStep,
}: UseMapAutoFocusOptions) {
  const [mapZoom, setMapZoom] = useState(initialZoom);
  const [autoFocusEnabled, setAutoFocusEnabled] = useState(enabledInitially);
  const targetRegionId = targetRegion?.id ?? null;
  const recommendedFocusZoom = useMemo(
    () =>
      targetRegion
        ? getRecommendedFocusZoom(targetRegion.paths, map.viewBoxWidth, map.viewBoxHeight, {
            maxZoom,
            minZoom,
          })
        : initialZoom,
    [initialZoom, map.viewBoxHeight, map.viewBoxWidth, maxZoom, minZoom, targetRegion],
  );

  useEffect(() => {
    if (!autoFocusEnabled || !targetRegionId) {
      return;
    }

    setMapZoom(recommendedFocusZoom);
  }, [autoFocusEnabled, recommendedFocusZoom, targetRegionId]);

  const handleZoomIn = useCallback(() => {
    setMapZoom((current) => Math.min(maxZoom, Number((current + zoomStep).toFixed(1))));
  }, [maxZoom, zoomStep]);

  const handleZoomOut = useCallback(() => {
    setMapZoom((current) => Math.max(minZoom, Number((current - zoomStep).toFixed(1))));
  }, [minZoom, zoomStep]);

  const resetMapZoom = useCallback(() => {
    setMapZoom(initialZoom);
  }, [initialZoom]);

  const focusCurrentTarget = useCallback(() => {
    setAutoFocusEnabled(true);
    if (targetRegionId) {
      setMapZoom(recommendedFocusZoom);
    }
  }, [recommendedFocusZoom, targetRegionId]);

  const showFullMap = useCallback(() => {
    setAutoFocusEnabled(false);
    setMapZoom(initialZoom);
  }, [initialZoom]);

  return {
    autoFocusEnabled,
    canZoomIn: mapZoom < maxZoom,
    canZoomOut: mapZoom > minZoom,
    focusCurrentTarget,
    focusRegionId: autoFocusEnabled ? targetRegionId : null,
    handleZoomIn,
    handleZoomOut,
    mapZoom,
    resetMapZoom,
    setAutoFocusEnabled,
    setMapZoom,
    showFullMap,
  };
}
