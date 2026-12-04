import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { parseArc, selectPlan, sha256 } from "./arc.mjs";
import { inspectPhi, applyPhi } from "./phi.mjs";

const root = path.resolve(import.meta.dirname, "..");
const errors = {
  USER_SPACES_DISABLED:
    "Enable Allow agents to operate your Spaces in Phi Settings > Developer before connecting.",
  SOURCE_MISSING:
    "A required source copy is missing. Restore the local run backup before continuing.",
  PHI_TIMEOUT:
    "No progress received from Phi for ten minutes. Inspect the saved run before resuming. Remove a stale migration.lock only after confirming the runner has stopped; see Troubleshooting. Never clear a pending write blindly.",
  ISOLATION_CHECK:
    "The sandbox endpoint is not exclusive. No browser operation was performed. Check the sandbox configuration.",
  RUNNER_MISSING:
    "Phi runner not found. Install Phi Browser or set PHI_SKILL_PATH to its skill folder.",
  PHI_CONNECTION:
    "Cannot complete the Phi operation. Open Phi, close its dialogs, enable both agent controls in Settings > Developer, then retry. If an import was interrupted, use Resume on that run.",
  SOURCE_CHANGED:
    "Arc changed since the preview. Analyze again and review a new plan.",
  PLAN_CHANGED: "The saved plan was changed. Restore it before resuming.",
  TARGET_CHANGED:
    "A destination profile or space is missing or changed. Inspect the local run before continuing.",
  PIN_SCOPE:
    "Essentials require profile scope in Phi. Change the pinned-tab scope to Profile, or deselect Essentials.",
  UNCERTAIN_WRITE:
    "A browser write was interrupted before its identity could be saved. Automatic retry is blocked to prevent duplicates. See the recovery guide.",
  UNCONFIRMED_WRITE:
    "Phi did not confirm an object identity. See the recovery guide before retrying.",
  MISSING_OBJECT: "This run is incomplete. Resume import before verifying.",
  MULTIPLE_WINDOWS:
    "Use a single Phi window for the destination space, then resume.",
  VERIFY_FAILED:
    "Readback found differences. See the local report. Redirected or reordered tabs may need review.",
  EEXIST:
    "This run is locked. Close other instances; see the recovery guide for a stale lock.",
};
export async function createApp({
  demo = false,
  privateRoot = path.join(root, "private"),
  inspect = inspectPhi,
  apply = applyPhi,
} = {}) {
  const token = randomBytes(32).toString("hex");
  const runsRoot = path.join(privateRoot, "runs");
  let analyzed,
    sourceBytes,
    sourcePath = null,
    inventory = null,
    busy = false;
  const jobs = new Map();
  const runPath = (id) => {
    if (!/^[a-f0-9-]{36}$/.test(id || ""))
      throw new Error("Invalid run identifier.");
    return path.join(runsRoot, id);
  };
  async function body(req) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 140 * 1024 * 1024) throw new Error("Request exceeds 140 MB.");
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    } catch {
      throw new Error("Invalid request JSON.");
    }
  }
  async function discover() {
    const packages = path.join(process.env.LOCALAPPDATA || "", "Packages");
    const paths = [];
    for (const dir of await fs
      .readdir(packages, { withFileTypes: true })
      .catch(() => [])) {
      if (dir.isDirectory() && dir.name.startsWith("TheBrowserCompany.Arc_")) {
        const file = path.join(
          packages,
          dir.name,
          "LocalCache/Local/Arc/StorableSidebar.json",
        );
        if (await fs.stat(file).catch(() => null)) paths.push(file);
      }
    }
    if (paths.length !== 1)
      throw new Error(
        "Arc source missing or ambiguous. Choose your StorableSidebar.json file.",
      );
    return paths[0];
  }
  async function listRuns() {
    const dirs = await fs.readdir(runsRoot).catch(() => []),
      result = [];
    for (const id of dirs.filter((id) => /^[a-f0-9-]{36}$/.test(id))) {
      try {
        const dir = runPath(id),
          plan = JSON.parse(
            await fs.readFile(path.join(dir, "plan.json"), "utf8"),
          );
        const journal = JSON.parse(
          await fs
            .readFile(path.join(dir, "journal.json"), "utf8")
            .catch(() => "{}"),
        );
        result.push({
          id,
          started: Object.keys(journal).length > 0,
          at: plan.createdAt,
          counts: plan.counts,
          status: journal.pending
            ? "needs-review"
            : journal.status || "planned",
        });
      } catch {
        /* An incomplete local directory is not a valid run. */
      }
    }
    return result.sort((a, b) => b.at.localeCompare(a.at));
  }
  const server = http.createServer(async (req, res) => {
    let requestLock = false;
    const host = `127.0.0.1:${server.address().port}`,
      origin = `http://${host}`;
    const headers = {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    };
    const reply = (code, value) => {
      res.writeHead(code, {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(value));
    };
    try {
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        return reply(403, { error: "Local requests only." });
      const url = new URL(req.url, origin);
      if (!url.pathname.startsWith("/api/")) {
        const file = {
          "/": ["index.html", "text/html"],
          "/app.js": ["app.js", "text/javascript"],
          "/style.css": ["style.css", "text/css"],
        }[url.pathname];
        if (!file || req.method !== "GET")
          return reply(404, { error: "Not found." });
        const data = await fs.readFile(path.join(root, "ui", file[0]));
        res.writeHead(200, {
          ...headers,
          "Content-Type": file[1] + "; charset=utf-8",
        });
        return res.end(data);
      }
      const supplied = Buffer.from(
          String(req.headers["x-arc-phi-token"] || ""),
        ),
        expected = Buffer.from(token);
      if (
        supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)
      )
        return reply(403, {
          error: "Reopen the link printed by the launcher.",
        });
      if (url.pathname === "/api/state" && req.method === "GET")
        return reply(200, {
          demo,
          busy,
          activeJob:
            [...jobs.values()].find((j) => j.status === "running") || null,
          runs: await listRuns(),
        });
      if (url.pathname === "/api/job" && req.method === "GET") {
        const job = jobs.get(url.searchParams.get("id"));
        return reply(job ? 200 : 404, job || { error: "Unknown job." });
      }
      if (req.method !== "POST") return reply(405, { error: "POST required." });
      if (busy)
        return reply(409, {
          error: "An operation is running. Wait for it to finish.",
        });
      busy = true;
      requestLock = true;
      const input = await body(req);
      if (url.pathname === "/api/scan") {
        sourcePath = null;
        if (demo)
          sourceBytes = await fs.readFile(
            path.join(root, "examples/arc-sidebar.json"),
          );
        else if (typeof input.contents === "string")
          sourceBytes = Buffer.from(input.contents, "utf8");
        else {
          sourcePath = await discover();
          sourceBytes = await fs.readFile(sourcePath);
        }
        analyzed = parseArc(sourceBytes);
        return reply(200, analyzed);
      }
      if (url.pathname === "/api/connect") {
        inventory = demo
          ? {
              profiles: [
                {
                  profileId: "Default",
                  displayName: "Personal",
                  agentOnly: false,
                },
              ],
              spaces: [
                {
                  spaceId: "demo-personal",
                  name: "Personal",
                  profileId: "Default",
                },
              ],
            }
          : await inspect();
        return reply(200, inventory);
      }
      if (url.pathname === "/api/plan") {
        if (!analyzed || !inventory)
          throw new Error("Analyze Arc and connect Phi first.");
        const plan = selectPlan(analyzed, input, inventory);
        if (
          sourcePath &&
          sha256(await fs.readFile(sourcePath)) !== analyzed.sourceHash
        )
          throw new Error("SOURCE_CHANGED");
        if (demo) return reply(200, { id: "demo", ...plan, demo: true });
        const id = randomUUID(),
          directory = runPath(id);
        await fs.mkdir(directory, { recursive: true });
        await fs.writeFile(path.join(directory, "source.json"), sourceBytes, {
          flag: "wx",
        });
        const saved = {
          ...plan,
          id,
          createdAt: new Date().toISOString(),
          source: path.join(directory, "source.json"),
          ...(sourcePath ? { discoveredSource: sourcePath } : {}),
        };
        await fs.writeFile(
          path.join(directory, "plan.json"),
          JSON.stringify(saved, null, 2),
          { flag: "wx" },
        );
        await fs.writeFile(
          path.join(directory, "phi-before.json"),
          JSON.stringify(inventory, null, 2),
          { flag: "wx" },
        );
        return reply(200, saved);
      }
      if (["/api/apply", "/api/verify"].includes(url.pathname)) {
        if (demo) throw new Error("Demo mode never changes Phi.");
        const directory = runPath(input.id);
        await fs.access(path.join(directory, "plan.json"));
        const started = await fs
          .access(path.join(directory, "journal.json"))
          .then(
            () => true,
            () => false,
          );
        if (!started && url.pathname === "/api/verify")
          throw new Error("MISSING_OBJECT");
        if (!started && input.confirmed !== true)
          throw new Error("Review and confirm this new import first.");
        const id = randomUUID(),
          job = { id, runId: input.id, status: "running", completed: 0 };
        jobs.set(id, job);
        busy = true;
        requestLock = false;
        Promise.resolve()
          .then(() =>
            apply(directory, url.pathname === "/api/verify", (value) => {
              job.completed = value.completed;
            }),
          )
          .then((result) => {
            job.status = "complete";
            job.result = result;
          })
          .catch((error) => {
            job.status = "failed";
            job.error =
              errors[error.message] ||
              errors[error.code] ||
              errors.PHI_CONNECTION;
          })
          .finally(() => {
            busy = false;
          });
        return reply(202, { id });
      }
      return reply(404, { error: "Not found." });
    } catch (error) {
      // Only application-authored validation messages can reach the UI.
      const message =
        errors[error.message] ||
        errors[error.code] ||
        (error.code ? "Cannot access a required local file." : error.message);
      reply(400, { error: message });
    } finally {
      if (requestLock) busy = false;
    }
  });
  return { server, token };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  if (Number(process.versions.node.split(".")[0]) < 22)
    throw new Error("Node.js 22+ is required.");
  const demo = process.argv.includes("--demo");
  if (process.platform !== "win32" && !demo)
    throw new Error(
      "Migration is supported on Windows only. Use --demo to preview.",
    );
  const { server, token } = await createApp({ demo });
  server.listen(Number(process.env.ARC_PHI_PORT || 0), "127.0.0.1", () => {
    const url = `http://127.0.0.1:${server.address().port}/#${token}`;
    console.log(
      `Arc → Phi${demo ? " · DEMO" : ""}\n${url}\nKeep this window open. Press Ctrl+C to stop.`,
    );
    if (process.argv.includes("--open"))
      spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
        windowsHide: true,
        stdio: "ignore",
      }).on("error", () => {});
  });
}
