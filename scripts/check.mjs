import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const ignored = new Set([".git", "private", "node_modules"]);
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else files.push(file);
  }
}
walk(root);
const failures = [];
for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  if (/\.(mjs|js)$/.test(file)) {
    const checked = spawnSync(process.execPath, ["--check", file], {
      encoding: "utf8",
      windowsHide: true,
    });
    if (checked.status !== 0) failures.push("Invalid syntax: " + rel);
  }
  if (file.endsWith(".md")) {
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1].split(" ")[0].split("#")[0];
      if (!target || /^https?:|^mailto:/.test(target)) continue;
      if (
        !fs.existsSync(
          path.resolve(path.dirname(file), decodeURIComponent(target)),
        )
      )
        failures.push(`Broken local link in ${rel}: ${target}`);
    }
  }
  if (rel.endsWith(".json") && !rel.startsWith("tests/")) {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      failures.push("Invalid JSON: " + rel);
    }
  }
  if (
    /^(journal|preview-summary)\.json$|^message-.*\.txt$|^\.env(?:\.|$)|\.lock$/.test(
      rel,
    )
  )
    failures.push("Unexpected local artifact: " + rel);
  if (/\.(mjs|js|json|md|txt|cmd|yml)$/.test(file)) {
    const text = fs.readFileSync(file, "utf8");
    if (/[A-Z]:[\\/]Users[\\/][^%<{]/.test(text))
      failures.push("Personal absolute path: " + rel);
    if (
      /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----/.test(
        text,
      )
    )
      failures.push("Possible credential: " + rel);
  }
}
const staged = spawnSync("git", ["ls-files", "--cached"], {
  cwd: root,
  encoding: "utf8",
  windowsHide: true,
});
if (staged.status === 0)
  for (const file of staged.stdout.split(/\r?\n/).filter(Boolean))
    if (
      /^(private|node_modules)\/|(^|\/)\.env(?:\.|$)|(^|\/)journal\.json$/.test(
        file,
      )
    )
      failures.push("Private file staged: " + file);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `Checked ${files.length} public files: syntax, local links, JSON and accidental private artifacts.`,
  );
