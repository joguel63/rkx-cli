import fs from "node:fs";
import path from "node:path";

export function findRepoRoot(start = process.cwd()) {
  let dir = start;
  for (;;) {
    if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return start; // fallback: cwd
    dir = parent;
  }
}
