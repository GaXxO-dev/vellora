// Vellora: curated official Gitmoji subset; see docs/git-workflow.md.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const allowed = new Set(
  "🎉 ✨ 🐛 🎨 💄 💫 ♻️ ⚡️ 🔒️ 🛂 ✅ 📝 🗃️ 👷 🚀 🔧 🔨 ➕ ➖ ⬆️ ⬇️ 📌 ♿️ 🏗️ 🌱 ⏪️ 🔀 🔖 🔥 🚚 🍱 🏷️ 💥 💚 📱 🚸 🔍️ 🚨 🤡 🙈 🧪 🚩 🔊 🥅"
    .split(" ")
    .map(normalize),
);
function normalize(value: string) {
  return value.replace(/\uFE0F/g, "");
}
function valid(subject: string): boolean {
  const match = /^(\S+) (?:\(([a-z][a-z0-9-]*)\): )?([A-Z][^\r\n]*)$/u.exec(subject);
  return (
    !!match &&
    allowed.has(normalize(match[1]!)) &&
    !match[3]!.endsWith(".") &&
    match[3]!.trim() === match[3]
  );
}
const [mode, input, ...extra] = process.argv.slice(2);
if (!input || extra.length || !["--file", "--range", "--subject"].includes(mode ?? "")) {
  console.error(
    "Usage: bun scripts/validate-commit.ts --file PATH | --range BASE..HEAD | --subject SUBJECT",
  );
  process.exit(2);
}
let subjects: string[];
if (mode === "--file") {
  subjects = [readFileSync(input, "utf8").split(/\r?\n/)[0] ?? ""];
} else if (mode === "--range") {
  if (!/^[0-9a-f]{7,64}\.\.[0-9a-f]{7,64}$/i.test(input))
    throw new Error("Use verified base/head commit hashes");
  subjects = execFileSync("git", ["log", "--format=%s", input, "--"], { encoding: "utf8" })
    .trimEnd()
    .split(/\r?\n/)
    .filter(Boolean);
} else {
  subjects = [input];
}
const rejected = subjects.filter((subject) => !valid(subject));
if (rejected.length) {
  console.error(
    "Invalid Gitmoji commit subject(s):",
    rejected.map((x) => JSON.stringify(x)).join("\n"),
  );
  console.error("Expected: ✨ (catalog): Add product filters");
  process.exit(1);
}
console.log(`Validated ${subjects.length} commit subject(s).`);
