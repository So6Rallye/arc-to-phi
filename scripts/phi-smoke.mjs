// Opt-in integration test. Never targets a default browser discovery configuration.
import fs from "node:fs/promises";
import path from "node:path";
import { createApp } from "../src/server.mjs";
import { flatten } from "../src/arc.mjs";
import { applyPhi } from "../src/phi.mjs";

if (
  process.platform !== "win32" ||
  process.env.ARC_PHI_ISOLATED !== "1" ||
  !process.env.PHI_USER_DATA_DIR ||
  process.env.PHI_NO_LAUNCH !== "1"
) {
  throw new Error(
    "Use an isolated Phi instance and the documented environment. See docs/en/testing.md.",
  );
}
const root = path.resolve(import.meta.dirname, "..");
const privateRoot = path.join(root, "private", "integration");
const record = path.join(privateRoot, "last-run.json");
if (process.argv.includes("--verify")) {
  const { directory } = JSON.parse(await fs.readFile(record, "utf8"));
  const result = await applyPhi(directory, true);
  console.log(
    JSON.stringify({
      status: result.status,
      errors: result.errors,
      counts: result.counts,
    }),
  );
} else {
  const { server, token } = await createApp({ privateRoot });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/`;
  async function request(route, input) {
    const r = await fetch(base + route, {
      method: input === undefined ? "GET" : "POST",
      headers: { "X-Arc-Phi-Token": token, "Content-Type": "application/json" },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    return data;
  }
  async function run(mode, id) {
    const started = await request(mode, { id, confirmed: mode === "apply" });
    let job;
    do {
      await new Promise((resolve) => setTimeout(resolve, 300));
      job = await request("job?id=" + started.id);
    } while (job.status === "running");
    if (job.status !== "complete") throw new Error(job.error);
    return job.result;
  }
  try {
    const source = await request("scan", {
      contents: await fs.readFile(
        path.join(root, "examples/arc-sidebar.json"),
        "utf8",
      ),
    });
    const inventory = await request("connect", {});
    const label = "Smoke " + new Date().toISOString().replace(/[:.]/g, "-");
    const plan = await request("plan", {
      profiles: Object.fromEntries(
        Object.values(source.profiles).map((p) => [
          p.id,
          {
            name: label + " " + p.name,
            essentials: p.essentials.map((n) => n.id),
          },
        ]),
      ),
      spaces: source.spaces.map((s) => ({
        id: s.id,
        name: label + " " + s.name,
        tabMode: process.argv.includes("--open-tabs") ? "open" : "bookmarks",
        items: flatten([...s.bookmarks, ...s.tabs]).map((n) => n.id),
      })),
    });
    const directory = path.join(privateRoot, "runs", plan.id);
    await fs.writeFile(record, JSON.stringify({ directory }, null, 2));
    const first = await run("apply", plan.id),
      second = await run("apply", plan.id),
      verified = await run("verify", plan.id);
    if (first.completed !== second.completed)
      throw new Error("Resume unexpectedly created additional objects.");
    const proof = {
      at: new Date().toISOString(),
      status: verified.status,
      counts: plan.counts,
      completed: first.completed,
      resumeCreated: second.completed - first.completed,
      initialProfiles: inventory.profiles.length,
      initialSpaces: inventory.spaces.length,
    };
    await fs.writeFile(
      path.join(privateRoot, "result.json"),
      JSON.stringify(proof, null, 2),
    );
    console.log(JSON.stringify(proof));
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
