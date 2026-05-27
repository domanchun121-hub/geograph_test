import { DailyChallengeApp } from "../components/DailyChallengeApp";
import { ExamModeApp } from "../components/ExamModeApp";
import { LevelChallengeApp } from "../components/LevelChallengeApp";
import { LocateItPracticeApp } from "../components/LocateItPracticeApp";
import { MapPracticeApp } from "../components/MapPracticeApp";
import { MatchItPracticeApp } from "../components/MatchItPracticeApp";
import { NameItPracticeApp } from "../components/NameItPracticeApp";
import { ProgressDashboard } from "../components/ProgressDashboard";
import { ShapePuzzleApp } from "../components/ShapePuzzleApp";
import { WrongAnswerRescuePracticeApp } from "../components/WrongAnswerRescuePracticeApp";
import type { GeoContentPackage } from "../training";
import type { TrainingMode } from "../types/training";
import type { AppMode } from "./trainingRoutes";

export function renderTrainingMode(activeMode: AppMode, contentPackage: GeoContentPackage) {
  const mode: TrainingMode = contentPackage.mode;

  switch (activeMode) {
    case "daily":
      return <DailyChallengeApp contentPackage={contentPackage} />;
    case "levels":
      return <LevelChallengeApp contentPackage={contentPackage} />;
    case "rescue":
      return <WrongAnswerRescuePracticeApp mode={mode} />;
    case "exam":
      return <ExamModeApp contentPackage={contentPackage} />;
    case "puzzle":
      return <ShapePuzzleApp mode={mode} />;
    case "progress":
      return <ProgressDashboard mode={mode} />;
    case "locate":
      return <LocateItPracticeApp mode={mode} />;
    case "name":
      return <NameItPracticeApp mode={mode} />;
    case "match":
      return <MatchItPracticeApp mode={mode} />;
    case "drag-drop":
      return <MapPracticeApp mode={mode} />;
    case "home":
    default:
      return null;
  }
}
