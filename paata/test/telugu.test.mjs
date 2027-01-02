import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { playable, gone } from "../js/telugu.js";
import { fullSongs, FULL } from "../tools/update-telugu.mjs";
import { pickMix, pickEach } from "../js/api.js";
const names = (item, files) => fullSongs(FULL.find((c) => c.item === item), files.map(([name, title, length = "200", artist]) => ({ name, title, length, artist }))).map((s) => [s.title, s.film, s.artist]);
test("only full songs from the archive", () => { const s = { id: "1", title: "a", dur: 200, src: "https://archive.org/download/x/a.mp3" }; assert.ok(playable(s)); assert.ok(!playable({ ...s, dur: 30 })); for (const src of ["https://www.youtube.com/watch?v=1", "https://audio-ssl.itunes.apple.com/a.m4a", "javascript:1", undefined]) assert.ok(!playable({ ...s, src })); });
test("knows clips and videos from older versions", () => { assert.ok(gone({ clip: true }) && gone({ yt: "x" })); assert.ok(!gone({ id: "t1" }) && !gone(undefined)); });
test("cleans song names", () => {
  assert.deepEqual(names("uesiap", [["a.mp3", "30AlanatiMeti - 3 - 09.PARALOKA DWARAMU"], ["b.mp3", "15VG Songs5 - 06 - Meluko Viswasi"], ["c.mp3", "11Neeve - 002 STHUTHI MAHIMA"], ["x-English1-08.mp3", "JESUS"], ["y.mp3", "Short", "20"]]).map((s) => s[0]), ["Paraloka Dwaramu", "Meluko Viswasi", "Sthuthi Mahima"]);
  assert.deepEqual(names("Telugu_songs_1932-1939", [["1939-Mallipelli-Xxxx-Ennallo Ee Bandikhana-O.mp3"], ["1935-H-Title Music-B.mp3"]]), [["Ennallo Ee Bandikhana", "Mallipelli", "1930s films"]]);
  assert.equal(names("bhagavansreekrishna", [["7JaaruduKaaduChorudu.mp3", "New"]])[0][0], "Jaarudu Kaadu Chorudu");
  assert.equal(names("vemanayogi", [["a.mp3", "100HamsaMaanashodhaka"]])[0][0], "Hamsa Maanashodhaka");
});
test("each date gets its own mix", () => { const pool = Array.from({ length: 120 }, (_, i) => ({ id: "s" + i, kind: "abcd"[i % 4] })); for (const f of [pickMix, pickEach]) { const a = f(pool, "2027-01-01", []), b = f(pool, "2027-01-02", a.map((t) => t.id)); assert.equal(a.length, 30); assert.equal(b.length, 30); assert.ok(!b.some((t) => a.includes(t))); assert.deepEqual(a, f(pool, "2027-01-01", [])); } });
test("the shipped list has 500 or more full songs", async () => { const t = await readFile(new URL("../telugu.json", import.meta.url), "utf8"), d = JSON.parse(t); assert.ok(!/youtu|ytimg|itunes/i.test(t)); assert.ok(d.full.length >= 500 && !d.songs); assert.ok(d.full.every(playable)); assert.equal(new Set(d.full.map((s) => s.id)).size, d.full.length); });
test("draws a safe cover for every song", async () => { const { coverSvg } = await import("../js/covers.js"), d = JSON.parse(await readFile(new URL("../telugu.json", import.meta.url), "utf8")).full; const all = d.map(coverSvg); assert.ok(all.every((s) => s.startsWith("<svg") && !/NaN|undefined/.test(s))); assert.equal(new Set(all.filter((_, i) => !d[i].film)).size, d.filter((s) => !s.film).length); assert.equal(coverSvg(d[0]), all[0]); assert.ok(!coverSvg({ id: "1", title: "x", film: "<script>", kind: "Classic film" }).includes("<script>")); });
