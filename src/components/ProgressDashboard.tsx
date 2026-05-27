import { useMemo, useState } from "react";
import { ChinaMap } from "./ChinaMap";
import {
  CHINA_PROVINCIAL_REGION_KNOWLEDGE,
  type GeographyRegionKnowledge,
} from "../data/geography";
import {
  QUESTION_TYPES,
  buildLearningStatusById,
  getAccuracyByQuestionType,
  getMasterySummary,
  isReviewDue,
  loadAndEnsureMasteryStore,
  summarizeLearningStatus,
} from "../training";
import type { MasterySchedulerRecord, QuestionType } from "../training";
import type { TrainingMode } from "../types/training";

type ConfusionPair = {
  key: string;
  label: string;
  reason: string;
  score: number;
};

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  locate: "定位",
  name: "识名",
  match: "配对",
  reasoning: "推理",
};

function formatPercent(value: number | null) {
  return value === null ? "--" : `${Math.round(value * 100)}%`;
}

function getRegionName(regionId: string) {
  return CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.find((region) => region.id === regionId)?.name ?? regionId;
}

function formatWeakTypes(record: MasterySchedulerRecord) {
  return record.weakQuestionTypes.map((questionType) => QUESTION_TYPE_LABELS[questionType]).join("、");
}

function buildCommonConfusionPairs(
  records: Record<string, MasterySchedulerRecord>,
  recentMistakeIds: Set<string>,
) {
  const regionsById = new Map(CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions.map((region) => [region.id, region]));
  const pairs = new Map<string, ConfusionPair>();

  for (const region of CHINA_PROVINCIAL_REGION_KNOWLEDGE.regions) {
    for (const confusion of region.commonConfusions) {
      if (!confusion.withId) {
        continue;
      }

      const otherRegion = regionsById.get(confusion.withId);
      if (!otherRegion) {
        continue;
      }

      const key = [region.id, otherRegion.id].sort().join(":");
      if (pairs.has(key)) {
        continue;
      }

      pairs.set(key, {
        key,
        label: `${region.name} ↔ ${otherRegion.name}`,
        reason: confusion.reason,
        score: getConfusionScore(region, otherRegion, records, recentMistakeIds),
      });
    }
  }

  return [...pairs.values()].sort((left, right) => right.score - left.score).slice(0, 6);
}

function getConfusionScore(
  left: GeographyRegionKnowledge,
  right: GeographyRegionKnowledge,
  records: Record<string, MasterySchedulerRecord>,
  recentMistakeIds: Set<string>,
) {
  const leftRecord = records[left.id];
  const rightRecord = records[right.id];
  return (
    1 +
    (leftRecord?.wrongCount ?? 0) +
    (rightRecord?.wrongCount ?? 0) +
    (leftRecord?.weakQuestionTypes.length ?? 0) +
    (rightRecord?.weakQuestionTypes.length ?? 0) +
    (recentMistakeIds.has(left.id) ? 2 : 0) +
    (recentMistakeIds.has(right.id) ? 2 : 0)
  );
}

export function ProgressDashboard({ mode }: { mode: TrainingMode }) {
  const itemIds = useMemo(() => mode.regions.map((region) => region.id), [mode.regions]);
  const [store, setStore] = useState(() => loadAndEnsureMasteryStore(itemIds));
  const now = useMemo(() => new Date(), [store]);
  const summary = getMasterySummary(store, itemIds, now);
  const accuracyByType = getAccuracyByQuestionType(store, itemIds);
  const records = itemIds.map((itemId) => store.items[itemId]).filter(Boolean);
  const weakRecords = records
    .filter((record) => record.weakQuestionTypes.length > 0)
    .sort((left, right) => right.wrongCount - left.wrongCount || left.accuracy - right.accuracy)
    .slice(0, 8);
  const dueRecords = records
    .filter((record) => isReviewDue(record, now.getTime()))
    .sort((left, right) => (left.nextReviewAt ?? "").localeCompare(right.nextReviewAt ?? ""))
    .slice(0, 8);
  const recentMistakeIds = new Set(store.recentMistakes.map((mistake) => mistake.itemId));
  const confusionPairs = buildCommonConfusionPairs(store.items, recentMistakeIds);
  const statusById = buildLearningStatusById(store, itemIds);
  const statusSummary = summarizeLearningStatus(statusById);

  function handleRefresh() {
    setStore(loadAndEnsureMasteryStore(itemIds));
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Progress</p>
          <h1>学习进度总览</h1>
        </div>
        <div className="score-card" aria-label="平均正确率">
          <strong>{formatPercent(summary.averageAccuracy)}</strong>
          <span>平均正确率</span>
        </div>
        <button className="restart-button" type="button" onClick={handleRefresh}>
          刷新
        </button>
      </header>

      <section className="dashboard-layout">
        <div className="dashboard-card-grid">
          <div className="dashboard-card">
            <span>已掌握</span>
            <strong>{summary.masteredCount}</strong>
          </div>
          <div className="dashboard-card">
            <span>薄弱项</span>
            <strong>{summary.weakCount}</strong>
          </div>
          <div className="dashboard-card">
            <span>到期复习</span>
            <strong>{summary.dueCount}</strong>
          </div>
          <div className="dashboard-card">
            <span>近期错题</span>
            <strong>{store.recentMistakes.length}</strong>
          </div>
        </div>

        <section className="dashboard-panel" aria-label="按模式正确率">
          <div className="panel-heading">
            <h2>按模式正确率</h2>
          </div>
          <div className="accuracy-grid">
            {QUESTION_TYPES.map((questionType) => (
              <div key={questionType}>
                <span>{QUESTION_TYPE_LABELS[questionType]}</span>
                <strong>{formatPercent(accuracyByType[questionType])}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel" aria-label="薄弱项">
          <div className="panel-heading">
            <h2>薄弱项</h2>
          </div>
          {weakRecords.length > 0 ? (
            <ol className="progress-list">
              {weakRecords.map((record) => (
                <li key={record.itemId}>
                  <strong>{getRegionName(record.itemId)}</strong>
                  <span>
                    {formatWeakTypes(record)} · 正确率 {formatPercent(record.accuracy)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty-state">暂无薄弱项</p>
          )}
        </section>

        <section className="dashboard-panel" aria-label="到期复习">
          <div className="panel-heading">
            <h2>到期复习</h2>
          </div>
          {dueRecords.length > 0 ? (
            <ol className="progress-list">
              {dueRecords.map((record) => (
                <li key={record.itemId}>
                  <strong>{getRegionName(record.itemId)}</strong>
                  <span>强度 {record.strength} · 尝试 {record.attempts}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty-state">暂无到期复习</p>
          )}
        </section>

        <section className="dashboard-panel" aria-label="常见混淆">
          <div className="panel-heading">
            <h2>常见混淆</h2>
          </div>
          <ol className="progress-list">
            {confusionPairs.map((pair) => (
              <li key={pair.key}>
                <strong>{pair.label}</strong>
                <span>{pair.reason}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="dashboard-panel dashboard-map-panel" aria-label="弱点地图">
          <div className="panel-heading">
            <h2>弱点地图</h2>
            <span>
              薄弱 {statusSummary.weakCount + statusSummary.criticalCount} · 掌握 {statusSummary.masteredCount}
            </span>
          </div>
          <ChinaMap
            completedIds={new Set()}
            hoveredRegionId={null}
            mapZoom={1}
            mode={mode}
            onRegionDoubleClick={() => undefined}
            regionStatusById={statusById}
            showLabels
            wrongTargetId={null}
          />
        </section>
      </section>
    </main>
  );
}
