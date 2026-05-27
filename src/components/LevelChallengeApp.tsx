import { useMemo, useState } from "react";
import { MapChallengeSession } from "./MapChallengeSession";
import { CHINA_PROVINCE_LEVELS, type ChinaProvinceLevel } from "../data/missions";
import {
  createChallengeQueue,
  createLocatePracticeTasks,
  type GeoContentPackage,
  loadAndEnsureMasteryStore,
} from "../training";

export function LevelChallengeApp({ contentPackage }: { contentPackage: GeoContentPackage }) {
  const [selectedLevel, setSelectedLevel] = useState<ChinaProvinceLevel | null>(null);
  const defaultFeatures = useMemo(
    () => contentPackage.layers.find((layer) => layer.id === contentPackage.defaultTarget.layerId)?.features ?? [],
    [contentPackage.defaultTarget.layerId, contentPackage.layers],
  );
  const itemIds = useMemo(() => defaultFeatures.map((feature) => feature.id), [defaultFeatures]);
  const queue = useMemo(() => {
    if (!selectedLevel) {
      return [];
    }

    return createChallengeQueue({
      itemIds: selectedLevel.regionIds,
      items: defaultFeatures,
      questionCount: selectedLevel.regionIds.length,
      questionType: "locate",
      seed: selectedLevel.id,
      store: loadAndEnsureMasteryStore(itemIds),
    });
  }, [defaultFeatures, itemIds, selectedLevel]);
  const taskQueue = useMemo(
    () =>
      selectedLevel
        ? createLocatePracticeTasks(queue, selectedLevel.id, {
            targetCategory: contentPackage.defaultTarget.category,
            targetLayerId: contentPackage.defaultTarget.layerId,
          })
        : [],
    [contentPackage.defaultTarget.category, contentPackage.defaultTarget.layerId, queue, selectedLevel],
  );

  if (selectedLevel) {
    return (
      <MapChallengeSession
        allowHints
        contentPackage={contentPackage}
        eyebrow="Level"
        kind="level"
        onBack={() => setSelectedLevel(null)}
        queue={taskQueue}
        sessionId={selectedLevel.id}
        title={selectedLevel.title}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">闯关</p>
          <h1>分区闯关</h1>
        </div>
      </header>
      <section className="level-grid">
        {CHINA_PROVINCE_LEVELS.map((level) => (
          <button className="level-card" key={level.id} onClick={() => setSelectedLevel(level)} type="button">
            <span>{level.regionIds.length} 题</span>
            <strong>{level.title}</strong>
            <p>{level.description}</p>
          </button>
        ))}
      </section>
    </main>
  );
}
