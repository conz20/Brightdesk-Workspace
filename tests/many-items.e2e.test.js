"use strict";

// One change must not look up every one of the blocks again, or Brightdesk Workspace stands still with many of them.
// It needs a display, so it only runs when asked, with the offline acceptance tests (see README.md).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const enabled = process.env.BRIGHTDESK_OFFLINE_E2E === "1";

test(
  "one change with many blocks does not look each of them up again",
  { skip: !enabled && "Needs a display. Set BRIGHTDESK_OFFLINE_E2E=1." },
  (t) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "brightdesk-many-"));
    t.after(() =>
      fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5 }),
    );
    const file = path.join(folder, "result.json");
    const args = [
      "--disable-gpu",
      `--user-data-dir=${path.join(folder, "profile")}`,
      "-r",
      path.join(__dirname, "offline", "many-items.js"),
      path.join(__dirname, ".."),
    ];
    if (process.platform === "linux" && process.getuid?.() === 0)
      args.unshift("--no-sandbox");
    const run = spawnSync(require("electron"), args, {
      encoding: "utf8",
      timeout: 180000,
      env: {
        ...process.env,
        HOME: path.join(folder, "profile"),
        BRIGHTDESK_MANY_RESULT: file,
      },
    });
    assert.ok(
      fs.existsSync(file),
      `Brightdesk Workspace did not finish (exit ${run.status}, signal ${run.signal}).\n${run.stderr}`,
    );
    const result = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(result.error, undefined);
    assert.ok(result.drawn >= result.count, `Only ${result.drawn} were drawn.`);
    assert.ok(
      result.lookups < result.count / 5,
      `${result.lookups} lookups for ${result.count} blocks.`,
    );
  },
);
