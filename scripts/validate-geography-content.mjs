import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

const dataModule = loadTypeScriptModule(
  resolve(projectRoot, "src/data/geography/chinaProvincialRegions.ts"),
);
const validationModule = loadTypeScriptModule(
  resolve(projectRoot, "src/data/geography/validation.ts"),
);

const result = validationModule.validateChinaProvincialKnowledgeSet(
  dataModule.CHINA_PROVINCIAL_REGION_KNOWLEDGE,
);

printResult(result);

if (!result.ok) {
  process.exitCode = 1;
}

function loadTypeScriptModule(filePath) {
  const source = readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filePath,
    reportDiagnostics: true,
  });

  const diagnostics = transpiled.diagnostics ?? [];
  const blockingDiagnostics = diagnostics.filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);

  if (blockingDiagnostics.length > 0) {
    const formatted = ts.formatDiagnosticsWithColorAndContext(blockingDiagnostics, {
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => projectRoot,
      getNewLine: () => "\n",
    });
    throw new Error(`Failed to transpile ${filePath}\n${formatted}`);
  }

  const module = {
    exports: {},
  };
  const context = {
    exports: module.exports,
    module,
    require: (specifier) => {
      throw new Error(`Unexpected runtime import "${specifier}" while loading ${filePath}`);
    },
  };

  vm.runInNewContext(transpiled.outputText, context, {
    filename: filePath,
  });

  return module.exports;
}

function printResult(result) {
  const summary = [
    `Checked ${result.checkedRegionCount} China provincial-level regions.`,
    `Errors: ${result.errorCount}`,
    `Warnings: ${result.warningCount}`,
  ].join(" ");

  if (result.ok) {
    console.log(`Geography metadata validation passed. ${summary}`);
    return;
  }

  console.error(`Geography metadata validation failed. ${summary}`);

  for (const issue of result.issues) {
    const location = [issue.regionId, issue.field].filter(Boolean).join(" ");
    const prefix = location ? `${issue.severity.toUpperCase()} ${issue.code} (${location})` : `${issue.severity.toUpperCase()} ${issue.code}`;
    console.error(`- ${prefix}: ${issue.message}`);
  }
}
