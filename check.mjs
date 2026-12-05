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
vm.runInNewContext(src + `;Object.assign(cc,{yearDays,encode,decode,decodeBits,buildScript,FONT,placeText,
  countFor,shadeReport,pixelsToRows,placeRows,PATTERNS,patternRows})`, { cc, btoa, atob });
const arr = a => [...a];

// font glyphs are 7 rows of equal width; text lands exactly where the hand-made 2001 HELLO WORLD did
for (const [ch, g] of Object.entries(cc.FONT)) {
  const rows = g.split("/");
  assert.ok(rows.length === 7 && rows.every(r => r.length === rows[0].length), `glyph ${ch}`);
}
const oldLink = "wB-B-AP-yWQQ8AcCAX8gEOALBn0AAADwA-KAP4AvGPQB_omMGfAHAgH_YNAHAA";
assert.deepEqual(arr(cc.placeText("hello world", 2001).lv), arr(cc.decodeBits(oldLink)));
assert.ok(arr(cc.placeText("hi", 2001, 2).lv).every(v => v === 0 || v === 2));
assert.match(cc.placeText("THIS IS FAR TOO LONG", 2001).error, /Too long/);
assert.match(cc.placeText("   ", 2001).error, /Type some text/);
assert.equal(cc.placeText("hi~", 2001).skipped, "~");

// layout matches GitHub: 2001 starts Monday (row 1), leap 2024 ends Tuesday in week 52
const y01 = cc.yearDays(2001), y24 = cc.yearDays(2024);
assert.deepEqual([y01[0].col, y01[0].row, y01.length], [0, 1, 365]);
assert.deepEqual([y01.at(-1).iso, y01.at(-1).col, y01.at(-1).row], ["2001-12-31", 52, 1]);
assert.deepEqual([y24.length, y24.at(-1).col, y24.at(-1).row], [366, 52, 2]);

// URL encoding round-trips every level; old one-bit links still open
const lv = new Uint8Array(366).map(() => Math.floor(Math.random() * 5));
assert.deepEqual(arr(cc.decode(cc.encode(lv))), arr(lv));
assert.equal(cc.decode("!!garbage").reduce((a, b) => a + b), 0);
assert.equal(cc.decodeBits(oldLink).filter(v => v === 4).length, 135);

// shades: 8 commits for the darkest gives the tested 1/3/5/8; warnings fire when GitHub would differ
assert.deepEqual([1, 2, 3, 4].map(l => cc.countFor(l, 8)), [1, 3, 5, 8]);
assert.deepEqual([1, 2, 3, 4].map(l => cc.countFor(l, 4)), [1, 2, 3, 4]);
const report = a => cc.shadeReport(Uint8Array.from(a), 8).join(" ");
assert.equal(report([4, 4, 4, 1]), "");
assert.match(report([4, 1, 1, 1]), /Only 25% .*\(1 of 4\)/);
assert.match(report([2, 2]), /every square will come out as shade 4/);
assert.match(report([3, 1]), /shade 3 will come out as shade 4/);

// images: dark pixels become the darkest shade, transparent ones stay empty
const px = (...levels) => Uint8ClampedArray.from(levels.flatMap(l => l < 0 ? [0, 0, 0, 0] : [255 - l * 63.75, 255 - l * 63.75, 255 - l * 63.75, 255]));
const strip = cc.pixelsToRows(px(...Array(7).fill([0, 1, 2, 3, 4, -1]).flat()), 6, 0.1, false);
assert.deepEqual(arr(strip), Array(7).fill(".1234."));
// every sample pattern fills a 53-week year with valid levels; the ramp uses all four shades
for (const name of Object.keys(cc.PATTERNS)) {
  const rows = cc.patternRows(name, 53);
  assert.ok(rows.length === 7 && rows.every(r => /^[.1-4]{53}$/.test(r)), name);
  assert.ok(cc.placeRows(rows, 2001, true).lv.some(v => v), name);
}
assert.equal(new Set(cc.patternRows("Shade ramp", 53).join("")).size, 4);

// generated scripts paint exactly the drawn days with each day's own commit count
const entries = [...y24].filter((d, i) => i === 0 || i === 365 || i % 37 === 5).map((d, k) => `${d.iso}:${1 + k % 3}`);
const want = Object.fromEntries(entries.map(e => e.split(":")).map(([d, n]) => [d, +n]));
for (const shell of ["bash", "ps"]) {
  const dir = mkdtempSync(join(tmpdir(), "cc-"));
  try {
    execSync("git init -q --bare -b trunk origin.git", { cwd: dir });
    const origin = join(dir, "origin.git").replace(/\\/g, "/");
    const script = cc.buildScript({ shell, user: "octo", repo: "canvas-2024", branch: "main",
      email: "1+octo@users.noreply.github.com", entries })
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
    assert.deepEqual(counts, want);
    console.log(`${shell}: ${log.length} commits on ${entries.length} days, each with its own count, pushed to main ✓`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log("all checks passed");
