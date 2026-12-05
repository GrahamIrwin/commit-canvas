// node check.mjs: tests the grid math and runs the generated scripts against a local bare repo.
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { execSync, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
const cc = {};
vm.runInNewContext(src + ";Object.assign(cc,{yearDays,encode,decode,buildScript,FONT,placeText})", { cc, btoa, atob });

// font glyphs are 7 rows of equal width; text lands exactly where the hand-made 2001 HELLO WORLD did
for (const [ch, g] of Object.entries(cc.FONT)) {
  const rows = g.split("/");
  assert.ok(rows.length === 7 && rows.every(r => r.length === rows[0].length), `glyph ${ch}`);
}
assert.equal(cc.encode(cc.placeText("hello world", 2001).lit), "wB-B-AP-yWQQ8AcCAX8gEOALBn0AAADwA-KAP4AvGPQB_omMGfAHAgH_YNAHAA");
assert.match(cc.placeText("THIS IS FAR TOO LONG", 2001).error, /Too long/);
assert.match(cc.placeText("   ", 2001).error, /Type some text/);
assert.equal(cc.placeText("hi~", 2001).skipped, "~");

// layout matches GitHub: 2001 starts Monday (row 1), leap 2024 ends Tuesday in week 52
const y01 = cc.yearDays(2001), y24 = cc.yearDays(2024);
assert.deepEqual([y01[0].col, y01[0].row, y01.length], [0, 1, 365]);
assert.deepEqual([y01.at(-1).iso, y01.at(-1).col, y01.at(-1).row], ["2001-12-31", 52, 1]);
assert.deepEqual([y24.length, y24.at(-1).col, y24.at(-1).row], [366, 52, 2]);

// URL encoding round-trips every bit
const lit = new Uint8Array(366).map(() => Math.random() < 0.3 ? 1 : 0);
assert.deepEqual([...cc.decode(cc.encode(lit))], [...lit]);
assert.equal(cc.decode("!!garbage").reduce((a, b) => a + b), 0);

// generated scripts paint exactly the drawn days, perDay commits each
const days = [...y24].filter((d, i) => i === 0 || i === 365 || i % 37 === 5).map(d => d.iso);
const perDay = 2;
for (const shell of ["bash", "ps"]) {
  const dir = mkdtempSync(join(tmpdir(), "cc-"));
  try {
    execSync("git init -q --bare -b trunk origin.git", { cwd: dir });
    const origin = join(dir, "origin.git").replace(/\\/g, "/");
    const script = cc.buildScript({ shell, user: "octo", repo: "canvas-2024", branch: "main",
      email: "1+octo@users.noreply.github.com", perDay, dates: days })
      .replace("https://github.com/octo/canvas-2024.git", `${origin} canvas-2024`);
    if (shell === "bash") execSync(script, { cwd: dir, shell: "bash", stdio: "pipe" });
    else {
      writeFileSync(join(dir, "run.ps1"), script);
      execSync("powershell -NoProfile -ExecutionPolicy Bypass -File run.ps1", { cwd: dir, stdio: "pipe" });
    }
    const log = execFileSync("git", ["log", "main", "--format=%ad|%ae", "--date=format:%Y-%m-%d"], { cwd: join(dir, "origin.git") })
      .toString().trim().split("\n");
    const counts = {};
    for (const l of log) { const [d, e] = l.split("|"); assert.equal(e, "1+octo@users.noreply.github.com"); counts[d] = (counts[d] || 0) + 1; }
    assert.deepEqual(Object.keys(counts).sort(), [...days]);
    assert.ok(Object.values(counts).every(n => n === perDay));
    console.log(`${shell}: ${log.length} commits on ${days.length} days, pushed to main ✓`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log("all checks passed");
