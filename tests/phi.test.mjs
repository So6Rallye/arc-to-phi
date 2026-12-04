import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { runPhi } from "../src/phi.mjs";

async function setup(t, candidates) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "arc-phi-isolation-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const previous = Object.fromEntries(
    ["ARC_PHI_ISOLATED", "PHI_USER_DATA_DIR", "PHI_NO_LAUNCH"].map((k) => [
      k,
      process.env[k],
    ]),
  );
  Object.assign(process.env, {
    ARC_PHI_ISOLATED: "1",
    PHI_USER_DATA_DIR: dir,
    PHI_NO_LAUNCH: "1",
  });
  t.after(() => {
    for (const [k, v] of Object.entries(previous))
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
  });
  await fs.mkdir(path.join(dir, "lib"));
  await fs.writeFile(
    path.join(dir, "CDPAgentSocket"),
    "isolated-pipe\nfictional-token\n",
  );
  await fs.writeFile(
    path.join(dir, "lib/cdp.mjs"),
    `export const discoverEndpoints=()=>${JSON.stringify(candidates)};`,
  );
  const runner = path.join(dir, "runner.mjs");
  await fs.writeFile(
    runner,
    "let source='';for await(const chunk of process.stdin)source+=chunk;const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor;await new AsyncFunction(source)();",
  );
  return runner;
}
test("sandbox guard refuses a fallback endpoint before the operation runs", async (t) => {
  const runner = await setup(t, [
    { socketPath: "isolated-pipe" },
    { socketPath: "personal-pipe" },
  ]);
  await assert.rejects(
    runPhi(
      "console.log('ARC_PHI:'+JSON.stringify({result:{ran:true}}));",
      () => {},
      runner,
    ),
    /ISOLATION_CHECK/,
  );
});
test("sandbox guard allows only the exact isolated endpoint", async (t) => {
  const runner = await setup(t, [{ socketPath: "isolated-pipe" }]);
  const result = await runPhi(
    "console.log('ARC_PHI:'+JSON.stringify({result:{ran:true}}));",
    () => {},
    runner,
  );
  assert.equal(result.ran, true);
});
test("sandbox guard refuses a mismatched endpoint", async (t) => {
  const runner = await setup(t, [{ socketPath: "personal-pipe" }]);
  await assert.rejects(
    runPhi(
      "console.log('ARC_PHI:'+JSON.stringify({result:{ran:true}}));",
      () => {},
      runner,
    ),
    /ISOLATION_CHECK/,
  );
});

test("runner preserves the actionable stale-lock error code", async (t) => {
  const runner = await setup(t, [{ socketPath: "isolated-pipe" }]);
  await assert.rejects(
    runPhi(
      "throw Object.assign(new Error('File already exists'),{code:'EEXIST'});",
      () => {},
      runner,
    ),
    /EEXIST/,
  );
});

test("active progress keeps a long runner alive beyond the idle timeout", async (t) => {
  const runner = await setup(t, [{ socketPath: "isolated-pipe" }]);
  let progress = 0;
  const source =
    "for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,300));console.log('ARC_PHI:'+JSON.stringify({progress:{completed:i}}));}console.log('ARC_PHI:'+JSON.stringify({result:{finished:true}}));";
  const result = await runPhi(
    source,
    () => {
      progress++;
    },
    runner,
    { idleTimeoutMs: 1000 },
  );
  assert.equal(result.finished, true);
  assert.equal(progress, 6);
});

test("a stalled runner fails with the dedicated idle timeout code", async (t) => {
  const runner = await setup(t, [{ socketPath: "isolated-pipe" }]);
  await assert.rejects(
    runPhi("await new Promise(r=>setTimeout(r,5000));", () => {}, runner, {
      idleTimeoutMs: 1000,
    }),
    /PHI_TIMEOUT/,
  );
});
