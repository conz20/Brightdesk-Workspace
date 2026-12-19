import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { engineInfo, searchTextMatchesPacked } from "./rust-engine.mjs";
import fallbackModule from "../src/rust-engine-fallback.js";

const fallback = fallbackModule.createJavaScriptFallback();
const nativeInfo = engineInfo();
if (nativeInfo.native !== true) {
  throw new Error("The Workspace page-search benchmark requires the compiled Rust native engine.");
}
const pageCount = 3_000;
const fields = [];
for (let index = 0; index < pageCount; index += 1) {
  fields.push((`Project ${index} overview and status; local workspace metadata. `).repeat(8));
  fields.push((`Quarterly forecast budget review for project ${index}; local notes only. `).repeat(8));
  fields.push((`Checklist item ${index}: update forecast and confirm milestones. `).repeat(8));
}

const sourceBytes = fields.reduce((total, value) => total + Buffer.byteLength(value, "utf8"), 0);
if (fields.length > 10_000 || sourceBytes > 8 * 1024 * 1024) {
  throw new Error("The local Workspace search benchmark fixture exceeds configured bounds.");
}

function rustSearch(query, candidates) {
  return searchTextMatchesPacked(query, candidates.join(String.fromCharCode(0)));
}

function measure(fn, iterations = 7) {
  fn("forecast", fields);
  const samplesMs = [];
  let lastResult = [];
  for (let index = 0; index < iterations; index += 1) {
    const started = performance.now();
    lastResult = fn("forecast", fields);
    samplesMs.push(performance.now() - started);
  }
  samplesMs.sort((a, b) => a - b);
  return {
    medianMs: Number(samplesMs[Math.floor(samplesMs.length / 2)].toFixed(2)),
    samplesMs: samplesMs.map(value => Number(value.toFixed(2))),
    resultCount: lastResult.length
  };
}

const expected = fallback.searchTextMatches("forecast", fields);
const actual = rustSearch("forecast", fields);
assert.deepEqual(actual, expected, "Native and JavaScript local-search results must match exactly.");

const javascript = measure(fallback.searchTextMatches);
const rust = measure(rustSearch);
console.log(JSON.stringify({
  benchmark: "Brightdesk Workspace local page text search",
  pages: pageCount,
  textFields: fields.length,
  sourceBytes,
  javascript,
  rust,
  speedupRatio: Number((javascript.medianMs / rust.medianMs).toFixed(2)),
  rustFaster: rust.medianMs < javascript.medianMs,
  parity: true
}, null, 2));
