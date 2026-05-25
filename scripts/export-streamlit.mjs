import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(rootDir, "dist");
const outputDir = join(rootDir, "streamlit_static");
const outputFile = join(outputDir, "demo.html");
const componentOutputFile = join(outputDir, "component.html");

const indexHtml = await readFile(join(distDir, "index.html"), "utf8");
let bundledHtml = indexHtml;

bundledHtml = await inlineStylesheets(bundledHtml);
bundledHtml = await inlineModuleScripts(bundledHtml);

await mkdir(outputDir, { recursive: true });
await writeFile(outputFile, bundledHtml, "utf8");
await writeFile(componentOutputFile, toComponentHtml(bundledHtml), "utf8");

console.log(`Wrote ${outputFile}`);
console.log(`Wrote ${componentOutputFile}`);

function toComponentHtml(html) {
  return html
    .replace(/<!doctype html>\s*/i, "")
    .replace(/<\/?html[^>]*>/gi, "")
    .replace(/<\/?head[^>]*>/gi, "")
    .replace(/<\/?body[^>]*>/gi, "")
    .replace(/<meta[^>]*>/gi, "")
    .replace(/<title>.*?<\/title>/gis, "")
    .trim();
}

async function inlineStylesheets(html) {
  const linkPattern = /<link rel="stylesheet" crossorigin href="([^"]+)">/g;
  let result = html;

  for (const match of html.matchAll(linkPattern)) {
    const [tag, href] = match;
    const css = await readDistAsset(href);
    result = result.replace(tag, () => `<style>\n${css}\n</style>`);
  }

  return result;
}

async function inlineModuleScripts(html) {
  const scriptPattern = /<script type="module" crossorigin src="([^"]+)"><\/script>/g;
  let result = html;

  for (const match of html.matchAll(scriptPattern)) {
    const [tag, src] = match;
    const js = await readDistAsset(src);
    result = result.replace(tag, () => `<script type="module">\n${js}\n</script>`);
  }

  return result;
}

async function readDistAsset(assetPath) {
  const normalizedPath = assetPath.startsWith("/") ? assetPath.slice(1) : assetPath;
  return readFile(join(distDir, normalizedPath), "utf8");
}
