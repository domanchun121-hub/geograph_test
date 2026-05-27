export type SvgPathBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
};

export type FocusZoomOptions = {
  minZoom?: number;
  maxZoom?: number;
};

const SVG_NUMBER_PATTERN = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const DEFAULT_MIN_ZOOM = 1;
const DEFAULT_MAX_ZOOM = 2.4;
const TARGET_VIEWPORT_FILL_RATIO = 0.42;

export function getSvgPathBounds(paths: string[]): SvgPathBounds | null {
  const points = paths.flatMap(parseSvgPathNumberPairs);

  if (points.length === 0) {
    return null;
  }

  const bounds = points.reduce(
    (current, point) => ({
      minX: Math.min(current.minX, point.x),
      minY: Math.min(current.minY, point.y),
      maxX: Math.max(current.maxX, point.x),
      maxY: Math.max(current.maxY, point.y),
    }),
    {
      minX: Number.POSITIVE_INFINITY,
      minY: Number.POSITIVE_INFINITY,
      maxX: Number.NEGATIVE_INFINITY,
      maxY: Number.NEGATIVE_INFINITY,
    },
  );

  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;

  return {
    ...bounds,
    width,
    height,
    centerX: bounds.minX + width / 2,
    centerY: bounds.minY + height / 2,
  };
}

export function getRecommendedFocusZoom(
  paths: string[],
  viewBoxWidth: number,
  viewBoxHeight: number,
  options: FocusZoomOptions = {},
) {
  const minZoom = options.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = options.maxZoom ?? DEFAULT_MAX_ZOOM;
  const bounds = getSvgPathBounds(paths);

  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    return minZoom;
  }

  const widthRatio = bounds.width / viewBoxWidth;
  const heightRatio = bounds.height / viewBoxHeight;
  const largestRatio = Math.max(widthRatio, heightRatio);
  const recommendedZoom = TARGET_VIEWPORT_FILL_RATIO / largestRatio;

  return clampZoom(Number(recommendedZoom.toFixed(1)), minZoom, maxZoom);
}

function parseSvgPathNumberPairs(path: string) {
  const values = (path.match(SVG_NUMBER_PATTERN) ?? [])
    .map(Number)
    .filter((value) => Number.isFinite(value));

  const points: Array<{ x: number; y: number }> = [];

  for (let index = 0; index < values.length - 1; index += 2) {
    points.push({ x: values[index], y: values[index + 1] });
  }

  return points;
}

function clampZoom(value: number, minZoom: number, maxZoom: number) {
  return Math.min(maxZoom, Math.max(minZoom, value));
}
