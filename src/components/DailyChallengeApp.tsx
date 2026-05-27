import { useMemo, useState } from "react";
import { MapChallengeSession } from "./MapChallengeSession";
import {
  createDailyChallenge,
  type GeoContentPackage,
  getDailyProgressComparison,
  loadAndEnsureMasteryStore,
} from "../training";

const DAILY_QUESTION_COUNT = 8;
const DAILY_TIME_LIMIT_SECONDS = 180;

function formatDelta(value: number | null) {
  if (value === null) {
    return "暂无昨日记录";
  }

  const percent = Math.abs(Math.round(value * 100));
  return value >= 0 ? `比上次提升 ${percent}%` : `比上次下降 ${percent}%`;
}

export function DailyChallengeApp({ contentPackage }: { contentPackage: GeoContentPackage }) {
  const [started, setStarted] = useState(false);
  const defaultFeatures = useMemo(
    () => contentPackage.layers.find((layer) => layer.id === contentPackage.defaultTarget.layerId)?.features ?? [],
    [contentPackage.defaultTarget.layerId, contentPackage.layers],
  );
  const itemIds = useMemo(() => defaultFeatures.map((feature) => feature.id), [defaultFeatures]);
  const challenge = useMemo(() => {
    const store = loadAndEnsureMasteryStore(itemIds);
    return createDailyChallenge({
      items: defaultFeatures,
      questionCount: DAILY_QUESTION_COUNT,
      store,
      targetCategory: contentPackage.defaultTarget.category,
      targetLayerId: contentPackage.defaultTarget.layerId,
    });
  }, [contentPackage.defaultTarget.category, contentPackage.defaultTarget.layerId, defaultFeatures, itemIds]);
  const comparison = getDailyProgressComparison();

  if (started) {
    return (
      <MapChallengeSession
        allowHints
        contentPackage={contentPackage}
        eyebrow="Daily"
        kind="daily"
        onBack={() => setStarted(false)}
        queue={challenge.queue}
        sessionId={challenge.id}
        timeLimitSeconds={DAILY_TIME_LIMIT_SECONDS}
        title={challenge.label}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">今日任务</p>
          <h1>3 分钟省份挑战</h1>
        </div>
        <div className="score-card" aria-label="今日挑战题量">
          <strong>{challenge.queue.length}</strong>
          <span>今日题目</span>
        </div>
        <button className="restart-button" type="button" onClick={() => setStarted(true)}>
          开始挑战
        </button>
      </header>

      <section className="dashboard-layout">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>挑战昨日自己</h2>
          </div>
          <div className="daily-compare-grid">
            <div>
              <span>今日</span>
              <strong>{comparison.today ? `${Math.round(comparison.today.accuracy * 100)}%` : "待完成"}</strong>
            </div>
            <div>
              <span>上次</span>
              <strong>{comparison.previous ? `${Math.round(comparison.previous.accuracy * 100)}%` : "--"}</strong>
            </div>
            <div>
              <span>变化</span>
              <strong>{formatDelta(comparison.accuracyDelta)}</strong>
            </div>
          </div>
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>今天只做这件事</h2>
          </div>
          <p className="empty-state">
            系统会优先抽取到期复习、薄弱项和最近错题，再补入随机新题。短任务比一次刷完 34 个省更适合坚持。
          </p>
        </section>
      </section>
    </main>
  );
}
