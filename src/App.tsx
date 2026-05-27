import { useState } from "react";
import { TrainingHome } from "./components/TrainingHome";
import { CHINA_PROVINCE_CONTENT_PACKAGE } from "./content/china";
import { getTrainingRoute, type AppMode } from "./navigation/trainingRoutes";
import { renderTrainingMode } from "./navigation/renderTrainingMode";

function App() {
  const [activeMode, setActiveMode] = useState<AppMode>("home");
  const activeRoute = getTrainingRoute(activeMode);

  return (
    <>
      <nav className="mode-switch-bar" aria-label="训练模式">
        <div className="mode-switch">
          <button className={activeMode === "home" ? "is-active" : ""} onClick={() => setActiveMode("home")} type="button">
            学习首页
          </button>
          {activeRoute ? <span className="active-route-label">{activeRoute.label}</span> : null}
        </div>
      </nav>
      {activeMode === "home" ? (
        <TrainingHome onSelectMode={setActiveMode} />
      ) : (
        renderTrainingMode(activeMode, CHINA_PROVINCE_CONTENT_PACKAGE)
      )}
    </>
  );
}

export default App;
