import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";

export function findRunner() {
  const roots = [
    process.env.PHI_SKILL_PATH,
    path.join(
      process.env.ProgramFiles || "C:/Program Files",
      "Phi Browser/resources/phi-browser-skill",
    ),
    path.join(os.homedir(), ".codex/skills/phi-browser"),
  ].filter(Boolean);
  for (const root of roots) {
    const runner = path.join(root, "scripts/runner.mjs");
    if (fs.existsSync(runner)) return runner;
  }
  throw new Error("RUNNER_MISSING");
}
export function runPhi(
  script,
  onProgress = () => {},
  runner = findRunner(),
  { idleTimeoutMs = 10 * 60 * 1000 } = {},
) {
  if (process.env.ARC_PHI_ISOLATED === "1") {
    const bridge = pathToFileURL(
      path.join(path.dirname(runner), "lib/cdp.mjs"),
    ).href;
    script = `
const isolationFs = await import('node:fs');
const isolationPath = await import('node:path');
const { discoverEndpoints: isolationEndpoints } = await import(${JSON.stringify(bridge)});
if (!process.env.PHI_USER_DATA_DIR || process.env.PHI_NO_LAUNCH !== '1') throw Error('ISOLATION_CHECK');
const isolationExpected = isolationFs.readFileSync(isolationPath.join(process.env.PHI_USER_DATA_DIR,'CDPAgentSocket'),'utf8').split('\\n')[0].trim();
const isolationCandidates = isolationEndpoints();
if (isolationCandidates.length !== 1 || isolationCandidates[0].socketPath !== isolationExpected) throw Error('ISOLATION_CHECK');
${script}`;
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [runner], {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let buffer = "",
      result,
      errorCode;
    let timeout;
    const armTimeout = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        errorCode = "PHI_TIMEOUT";
        child.kill();
      }, idleTimeoutMs);
    };
    armTimeout();
    // Consume stderr without logging it: browser errors can contain private URLs.
    child.stderr.on("data", () => {});
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const start = line.indexOf("ARC_PHI:");
        if (start < 0) continue;
        try {
          const message = JSON.parse(line.slice(start + 8));
          armTimeout();
          if (message.error) errorCode = message.error;
          if (message.progress) onProgress(message.progress);
          if (message.result) result = message.result;
        } catch {
          /* Ignore unrelated runner output. */
        }
      }
      if (buffer.length > 1024 * 1024) buffer = "";
    });
    child.on("error", () => reject(new Error("PHI_CONNECTION")));
    child.on("close", (code) => {
      clearTimeout(timeout);
      code === 0 && result
        ? resolve(result)
        : reject(new Error(errorCode || "PHI_CONNECTION"));
    });
    child.stdin.on("error", () => {});
    child.stdin.end(
      `try {\n${script}\n} catch (e) { console.log('ARC_PHI:'+JSON.stringify({error:e.code==='EEXIST'?'EEXIST':/^[A-Z_]+$/.test(e.message)?e.message:'PHI_CONNECTION'})); process.exitCode=1; }`,
    );
  });
}
export function inspectPhi() {
  return runPhi(
    `const profiles = await listProfiles(), spaces = await listSpaces();
if (spaces.length) {
  try { await listBookmarks({space:spaces[0].spaceId}); }
  catch(e) { if(e.message.includes('user_space_operations_disabled')) throw Error('USER_SPACES_DISABLED'); throw e; }
}
console.log('ARC_PHI:'+JSON.stringify({result:{profiles,spaces}}));`,
  );
}
export function applyPhi(directory, verifyOnly, progress) {
  const runner = findRunner();
  const worker = pathToFileURL(
    path.resolve(import.meta.dirname, "migrate.mjs"),
  ).href;
  const bridge = pathToFileURL(
    path.join(path.dirname(runner), "lib/cdp.mjs"),
  ).href;
  return runPhi(
    `
const { migrate } = await import(${JSON.stringify(worker)});
const { readFileSync } = await import('node:fs');
const plan = JSON.parse(readFileSync(${JSON.stringify(path.join(directory, "plan.json"))}, 'utf8'));
let scope = 'profile';
if (Object.values(plan.profiles).some(p => p.essentials.length)) {
  const { connectBrowser } = await import(${JSON.stringify(bridge)});
  const client = await connectBrowser();
  try { scope = (await client.phi.send('agentSpace.pinned.scope.get', {})).scope; }
  finally { client.close(); }
}
  const api = {listProfiles,listSpaces,createProfile,createSpace,listPinnedTabs,addPinnedTab,listBookmarks,addBookmark,addBookmarkFolder,listSpaceTabs,openSpaceTab,activateSpace,progress:value=>console.log('ARC_PHI:'+JSON.stringify({progress:value}))};
  const result = await migrate(api, {...${JSON.stringify({ directory, verifyOnly })},scope});
  console.log('ARC_PHI:'+JSON.stringify({result}));
`,
    progress,
    runner,
  );
}
