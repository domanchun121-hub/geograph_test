import { TRAINING_ROUTES, type AppMode } from "../navigation/trainingRoutes";

export function TrainingHome({ onSelectMode }: { onSelectMode: (mode: AppMode) => void }) {
  const dailyRoute = TRAINING_ROUTES.find((route) => route.group === "daily");
  const rescueRoute = TRAINING_ROUTES.find((route) => route.group === "rescue");
  const freeRoutes = TRAINING_ROUTES.filter((route) => route.group === "free");

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">学习首页</p>
          <h1>今天先完成一轮有效训练</h1>
        </div>
        <div className="score-card" aria-label="推荐路径">
          <strong>3</strong>
          <span>个入口</span>
        </div>
      </header>

      <section className="home-action-grid">
        {dailyRoute ? (
          <button className="home-action-card is-primary" onClick={() => onSelectMode(dailyRoute.id)} type="button">
            <span>今日必做</span>
            <strong>{dailyRoute.label}</strong>
            <p>{dailyRoute.description}</p>
          </button>
        ) : null}
        {rescueRoute ? (
          <button className="home-action-card" onClick={() => onSelectMode(rescueRoute.id)} type="button">
            <span>补漏洞</span>
            <strong>{rescueRoute.label}</strong>
            <p>{rescueRoute.description}</p>
          </button>
        ) : null}
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <h2>自由练习</h2>
          <span>{freeRoutes.length} 个模式</span>
        </div>
        <div className="free-practice-grid">
          {freeRoutes.map((route) => (
            <button key={route.id} onClick={() => onSelectMode(route.id)} type="button">
              <strong>{route.label}</strong>
              <span>{route.description}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
