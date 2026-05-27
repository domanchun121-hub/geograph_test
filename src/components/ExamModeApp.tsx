import { useMemo, useState } from "react";
import { MapChallengeSession } from "./MapChallengeSession";
import {
  createExamChallenge,
  createLocatePracticeTasks,
  type GeoContentPackage,
  loadAndEnsureMasteryStore,
  NO_RETRY_POLICY,
} from "../training";

const EXAM_QUESTION_COUNT = 20;

export function ExamModeApp({ contentPackage }: { contentPackage: GeoContentPackage }) {
  const [sessionSeed, setSessionSeed] = useState(() => `exam:${Date.now()}`);
  const [started, setStarted] = useState(false);
  const defaultFeatures = useMemo(
    () => contentPackage.layers.find((layer) => layer.id === contentPackage.defaultTarget.layerId)?.features ?? [],
    [contentPackage.defaultTarget.layerId, contentPackage.layers],
  );
  const itemIds = useMemo(() => defaultFeatures.map((feature) => feature.id), [defaultFeatures]);
  const exam = useMemo(
    () =>
      createExamChallenge({
        items: defaultFeatures,
        questionCount: EXAM_QUESTION_COUNT,
        seed: sessionSeed,
        store: loadAndEnsureMasteryStore(itemIds),
      }),
    [defaultFeatures, itemIds, sessionSeed],
  );
  const examQueue = useMemo(
    () =>
      createLocatePracticeTasks(exam.queue, exam.id, {
        targetCategory: contentPackage.defaultTarget.category,
        targetLayerId: contentPackage.defaultTarget.layerId,
      }),
    [contentPackage.defaultTarget.category, contentPackage.defaultTarget.layerId, exam.id, exam.queue],
  );

  if (started) {
    return (
      <MapChallengeSession
        allowLabelToggle={false}
        allowHints={false}
        contentPackage={contentPackage}
        eyebrow="Exam"
        kind="exam"
        onBack={() => setStarted(false)}
        queue={examQueue}
        revealAnswerAfterEachQuestion={false}
        retryPolicy={NO_RETRY_POLICY}
        sessionId={exam.id}
        title={exam.label}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">考试</p>
          <h1>省份定位模拟测</h1>
        </div>
        <div className="score-card">
          <strong>{exam.queue.length}</strong>
          <span>题</span>
        </div>
        <button
          className="restart-button"
          onClick={() => {
            setSessionSeed(`exam:${Date.now()}`);
            setStarted(true);
          }}
          type="button"
        >
          开始考试
        </button>
      </header>
      <section className="dashboard-panel exam-intro">
        <h2>考试规则</h2>
        <p>不显示省名，不提供提示，答错不立即公布答案。完成后统一查看星级和报告。</p>
      </section>
    </main>
  );
}
