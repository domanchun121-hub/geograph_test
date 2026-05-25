import { useEffect, useMemo, useState } from "react";
import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  MAP_DECORATION_PATHS,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  PROVINCES,
  type ProvinceVector,
} from "./data/provinces";

const STORAGE_KEY = "junior-geography-map-demo-state";
const MAP_PROVINCE_SELECTOR = "[data-map-province-id]";

type Feedback = {
  type: "idle" | "success" | "error" | "info";
  text: string;
};

type Mistake = {
  provinceId: string;
  provinceName: string;
  droppedOn: string;
};

type PracticeState = {
  completedIds: string[];
  mistakes: Mistake[];
  feedback: Feedback;
};

const initialState: PracticeState = {
  completedIds: [],
  mistakes: [],
  feedback: { type: "idle", text: "开始练习" },
};

const provinceById = new Map(PROVINCES.map((province) => [province.id, province]));

const provincePathCollisionDetection: CollisionDetection = ({ droppableContainers, pointerCoordinates }) => {
  if (!pointerCoordinates) {
    return [];
  }

  const provinceId = getMapProvinceIdFromPoint(pointerCoordinates.x, pointerCoordinates.y);

  if (!provinceId) {
    return [];
  }

  const droppableContainer = droppableContainers.find((container) => container.id === provinceId);

  return droppableContainer ? [{ id: droppableContainer.id }] : [];
};

function getMapProvinceIdFromPoint(x: number, y: number) {
  const elements = document.elementsFromPoint(x, y);

  for (const element of elements) {
    const provinceElement = element.closest(MAP_PROVINCE_SELECTOR);
    const provinceId = provinceElement?.getAttribute("data-map-province-id");

    if (provinceId) {
      return provinceId;
    }
  }

  return null;
}

function loadPracticeState(): PracticeState {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);

    if (!rawValue) {
      return initialState;
    }

    const parsed = JSON.parse(rawValue) as Partial<PracticeState>;
    const validIds = new Set(PROVINCES.map((province) => province.id));
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is string => typeof id === "string" && validIds.has(id))
      : [];
    const mistakes = Array.isArray(parsed.mistakes)
      ? parsed.mistakes.filter(
          (mistake): mistake is Mistake =>
            typeof mistake?.provinceId === "string" &&
            typeof mistake?.provinceName === "string" &&
            typeof mistake?.droppedOn === "string",
        )
      : [];

    return {
      completedIds,
      mistakes,
      feedback:
        parsed.feedback && typeof parsed.feedback.text === "string"
          ? parsed.feedback
          : initialState.feedback,
    };
  } catch {
    return initialState;
  }
}

function App() {
  const [practiceState, setPracticeState] = useState<PracticeState>(() => loadPracticeState());
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [wrongTargetId, setWrongTargetId] = useState<string | null>(null);

  const completedIdSet = useMemo(() => new Set(practiceState.completedIds), [practiceState.completedIds]);
  const remainingProvinces = PROVINCES.filter((province) => !completedIdSet.has(province.id));
  const score = practiceState.completedIds.length;

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(practiceState));
  }, [practiceState]);

  useEffect(() => {
    if (!wrongTargetId) {
      return;
    }

    const timeoutId = window.setTimeout(() => setWrongTargetId(null), 900);
    return () => window.clearTimeout(timeoutId);
  }, [wrongTargetId]);

  function handleDragOver(event: DragOverEvent) {
    setHoveredProvinceId(event.over ? String(event.over.id) : null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setHoveredProvinceId(null);

    const activeId = String(event.active.id);
    const targetId = event.over ? String(event.over.id) : null;
    const activeProvince = provinceById.get(activeId);
    const targetProvince = targetId ? provinceById.get(targetId) : undefined;

    if (!activeProvince) {
      return;
    }

    if (!targetProvince) {
      setPracticeState((current) => ({
        ...current,
        feedback: { type: "info", text: `${activeProvince.name} 还没有放到地图区域` },
      }));
      return;
    }

    if (activeId === targetId) {
      setPracticeState((current) => {
        const completedIds = Array.from(new Set([...current.completedIds, activeId]));
        const isFinished = completedIds.length === PROVINCES.length;

        return {
          ...current,
          completedIds,
          feedback: {
            type: "success",
            text: isFinished
              ? `全部完成，得分 ${completedIds.length} / ${PROVINCES.length}`
              : `${activeProvince.name} 放置正确`,
          },
        };
      });
      return;
    }

    setWrongTargetId(targetId);
    setPracticeState((current) => ({
      ...current,
      mistakes: [
        {
          provinceId: activeProvince.id,
          provinceName: activeProvince.name,
          droppedOn: targetProvince.name,
        },
        ...current.mistakes,
      ].slice(0, 10),
      feedback: { type: "error", text: `${activeProvince.name} 放到了 ${targetProvince.name}，位置不对` },
    }));
  }

  function handleRestart() {
    window.localStorage.removeItem(STORAGE_KEY);
    setPracticeState(initialState);
    setHoveredProvinceId(null);
    setWrongTargetId(null);
  }

  return (
    <DndContext
      collisionDetection={provincePathCollisionDetection}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <main className="app-shell">
        <header className="top-bar">
          <div>
            <p className="eyebrow">初中地理</p>
            <h1>中国省份拖拽填图</h1>
          </div>
          <div className="score-card" aria-label="当前分数">
            <strong>
              {score} / {PROVINCES.length}
            </strong>
            <span>已完成</span>
          </div>
          <button className="restart-button" type="button" onClick={handleRestart}>
            重新开始
          </button>
        </header>

        <section className="practice-layout">
          <aside className="tag-panel" aria-label="省份名称标签">
            <div className="panel-heading">
              <h2>待填省级行政区</h2>
              <span>{remainingProvinces.length} 个</span>
            </div>
            <div className="tag-grid">
              {remainingProvinces.map((province) => (
                <ProvinceTag key={province.id} province={province} />
              ))}
            </div>
          </aside>

          <section className="map-panel" aria-label="中国地图">
            <div className="map-panel-heading">
              <div>
                <h2>中国地图练习区</h2>
                <p>标准地图矢量原型</p>
              </div>
              <div className="map-legend" aria-label="地图状态说明">
                <span className="legend-item legend-pending">待填</span>
                <span className="legend-item legend-correct">正确</span>
                <span className="legend-item legend-wrong">错误</span>
              </div>
            </div>
            <ChinaMap
              completedIds={completedIdSet}
              hoveredProvinceId={hoveredProvinceId}
              wrongTargetId={wrongTargetId}
            />
          </section>

          <aside className="feedback-panel" aria-label="练习反馈">
            <div className={`feedback feedback-${practiceState.feedback.type}`}>
              {practiceState.feedback.text}
            </div>
            <div className="panel-heading">
              <h2>错题列表</h2>
              <span>{practiceState.mistakes.length} 条</span>
            </div>
            {practiceState.mistakes.length === 0 ? (
              <p className="empty-state">暂无错题</p>
            ) : (
              <ol className="mistake-list">
                {practiceState.mistakes.map((mistake, index) => (
                  <li key={`${mistake.provinceId}-${mistake.droppedOn}-${index}`}>
                    <strong>{mistake.provinceName}</strong>
                    <span>放到了 {mistake.droppedOn}</span>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </section>
      </main>
    </DndContext>
  );
}

function ProvinceTag({ province }: { province: ProvinceVector }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: province.id,
  });

  return (
    <button
      ref={setNodeRef}
      className={`province-tag${isDragging ? " is-dragging" : ""}`}
      style={{
        transform: CSS.Translate.toString(transform),
      }}
      type="button"
      {...listeners}
      {...attributes}
      data-province-id={province.id}
    >
      {province.name}
    </button>
  );
}

function ChinaMap({
  completedIds,
  hoveredProvinceId,
  wrongTargetId,
}: {
  completedIds: Set<string>;
  hoveredProvinceId: string | null;
  wrongTargetId: string | null;
}) {
  return (
    <div className="china-map">
      <svg
        aria-label="中国省级行政区矢量地图"
        className="map-svg"
        preserveAspectRatio="xMidYMid meet"
        viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
        role="img"
      >
        <g className="map-decoration" aria-hidden="true">
          {MAP_DECORATION_PATHS.map((path) => (
            <path d={path} key={path} />
          ))}
        </g>
        {PROVINCES.map((province) => (
          <ProvinceRegion
            completedIds={completedIds}
            hoveredProvinceId={hoveredProvinceId}
            key={province.id}
            province={province}
            wrongTargetId={wrongTargetId}
          />
        ))}
      </svg>
    </div>
  );
}

function ProvinceRegion({
  completedIds,
  hoveredProvinceId,
  province,
  wrongTargetId,
}: {
  completedIds: Set<string>;
  hoveredProvinceId: string | null;
  province: ProvinceVector;
  wrongTargetId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: province.id,
  });
  const setRegionRef = (node: SVGGElement | null) => {
    setNodeRef(node as unknown as HTMLElement | null);
  };
  const isCompleted = completedIds.has(province.id);
  const isHovered = hoveredProvinceId === province.id || isOver;
  const isWrong = wrongTargetId === province.id;
  const isSmallLabel = province.name.length > 2;

  return (
    <g
      ref={setRegionRef}
      aria-label={`${province.name}投放区`}
      className={[
        "map-region",
        isCompleted ? "is-completed" : "",
        isHovered ? "is-hovered" : "",
        isWrong ? "is-wrong" : "",
      ].join(" ")}
      data-province-id={province.id}
      data-map-province-id={province.id}
      role="button"
    >
      {province.paths.map((path, index) => (
        <path
          d={path}
          data-province-id={province.id}
          data-map-province-id={province.id}
          key={`${province.id}-${index}`}
        />
      ))}
      <text
        dominantBaseline="middle"
        fontSize={isSmallLabel ? 13 : 15}
        textAnchor="middle"
        x={province.label.x}
        y={province.label.y}
      >
        {province.name}
      </text>
    </g>
  );
}

export default App;
