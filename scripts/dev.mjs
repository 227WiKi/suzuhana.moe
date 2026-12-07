import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { constants } from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { generateArchiveRegistry } from "./generate-archive-registry.mjs";

let timer;
let child;
let stopping = false;
let generation = Promise.resolve();

function reportGenerationError(error) {
  console.error(`Archive registry generation failed: ${error.message}`);
}

const watcher = watch("data", { recursive: true }, (event) => {
  // Next already watches the contents of imported JSON. Rescan when paths change.
  if (event !== "rename" || stopping) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    generation = generation.then(() => {
      if (!stopping) return generateArchiveRegistry();
    }).catch(reportGenerationError);
  }, 150);
});

function stopWatching() {
  stopping = true;
  clearTimeout(timer);
  watcher.close();
}

watcher.on("error", (error) => {
  console.error(`Archive registry watcher stopped: ${error.message}`);
  stopWatching();
  process.exitCode = 1;
  child?.kill();
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    stopWatching();
    process.exitCode = 128 + constants.signals[signal];
    child?.kill(signal);
  });
}

try {
  generation = generateArchiveRegistry();
  await generation;
  if (!stopping) {
    const next = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
    child = spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], { stdio: "inherit" });
    child.once("error", (error) => {
      console.error(`Next.js development server failed to start: ${error.message}`);
      stopWatching();
      process.exitCode = 1;
    });
    child.once("exit", (code, signal) => {
      stopWatching();
      process.exitCode ??= signal ? 128 + constants.signals[signal] : code;
    });
  }
} catch (error) {
  stopWatching();
  reportGenerationError(error);
  process.exitCode = 1;
}
