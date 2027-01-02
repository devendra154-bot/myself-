import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { clip, isTelugu, unique, playable } from "../js/telugu.js";
import { fullSongs, FULL, topUp } from "../tools/update-telugu.mjs";
import { pickMix, pickEach } from "../js/api.js";
const x = { wrapperType: "track", trackId: 5, trackName: 'Chuttamalle (From "Devara Part 1")', collectionName: 'Chuttamalle (From "Devara Part 1") - Single', artistName: "A", primaryGenreName: "Telugu", previewUrl: "https://audio-ssl.itunes.apple.com/a.m4a", releaseDate: "2024-08-05T12:00:00Z", trackViewUrl: "https://music.apple.com/in/album/1?i=5&uo=4" };
const names = (item, files) => fullSongs(FULL.find((c) => c.item === item), files.map(([name, title, length = "200", artist]) => ({ name, title, length, artist }))).map((s) => [s.title, s.film, s.artist]);
test("reads a song and its film", () => { const s = clip(x); assert.deepEqual([s.title, s.film, s.clip, s.link], ["Chuttamalle", "Devara Part 1", true, "https://music.apple.com/in/album/1?i=5"]); assert.ok(playable(s)); });
test("only released Telugu songs", () => { assert.ok(isTelugu(x)); assert.ok(!isTelugu({ ...x, primaryGenreName: "Tamil" })); assert.ok(!isTelugu({ ...x, releaseDate: "2999-01-01" })); assert.ok(!isTelugu({ ...x, previewUrl: "" })); });
test("only audio from the two allowed places", () => { for (const src of ["https://www.youtube.com/watch?v=1", "javascript:1", "http://archive.org/download/a.mp3", undefined]) assert.ok(!playable({ id: "1", title: "a", src })); });
test("the same song is listed once", () => assert.equal(unique([clip(x), { ...clip(x), id: "a-6" }]).length, 1));
test("a short day is topped up from earlier songs", () => { const l = (n, a) => Array.from({ length: n }, (_, i) => ({ id: a + i, title: a + i, artist: "x", rank: i + 1 })); const r = topUp(l(100, "n"), l(700, "o")); assert.ok(r.length >= 500); assert.equal(r.filter((s) => s.rank).length, 100); });
test("cleans full song names", () => {
  assert.deepEqual(names("uesiap", [["a.mp3", "30AlanatiMeti - 3 - 09.PARALOKA DWARAMU"], ["b.mp3", "15VG Songs5 - 06 - Meluko Viswasi"], ["c.mp3", "11Neeve - 002 STHUTHI MAHIMA"], ["x-English1-08.mp3", "JESUS"], ["y.mp3", "Short", "20"]]).map((s) => s[0]), ["Paraloka Dwaramu", "Meluko Viswasi", "Sthuthi Mahima"]);
  assert.deepEqual(names("Telugu_songs_1932-1939", [["1939-Mallipelli-Xxxx-Ennallo Ee Bandikhana-O.mp3"], ["1935-H-Title Music-B.mp3"]]), [["Ennallo Ee Bandikhana", "Mallipelli", "1930s films"]]);
  assert.equal(names("bhagavansreekrishna", [["7JaaruduKaaduChorudu.mp3", "New"]])[0][0], "Jaarudu Kaadu Chorudu");
});
test("each date gets its own mix", () => { const pool = Array.from({ length: 120 }, (_, i) => ({ id: "s" + i, kind: "abcd"[i % 4] })); for (const f of [pickMix, pickEach]) { const a = f(pool, "2027-01-01", []), b = f(pool, "2027-01-02", a.map((t) => t.id)); assert.equal(a.length, 30); assert.equal(b.length, 30); assert.ok(!b.some((t) => a.includes(t))); assert.deepEqual(a, f(pool, "2027-01-01", [])); } });
test("the shipped list is complete and free of YouTube", async () => { const t = await readFile(new URL("../telugu.json", import.meta.url), "utf8"), d = JSON.parse(t); assert.ok(!/youtu|ytimg/i.test(t)); assert.ok(d.songs.length >= 500 && d.full.length > 300); assert.ok([...d.songs, ...d.full].every(playable)); assert.equal(new Set([...d.songs, ...d.full].map((s) => s.id)).size, d.songs.length + d.full.length); });
