import test from "node:test"; import assert from "node:assert/strict";
import { isSong, names, parse, build } from "../tools/update-telugu.mjs";
import { pickMix } from "../js/api.js";
const DAY = 864e5, now = Date.parse("2027-01-10T00:00:00Z");
const entry = (id, title, link = "watch?v=") => `<entry><yt:videoId>${id}</yt:videoId><link rel="alternate" href="https://www.youtube.com/${link}${id}"/><published>2027-01-09T00:00:00+00:00</published><media:title>${title}</media:title><media:statistics views="500"/></entry>`;
test("keeps songs, drops clips and collections", () => {
  for (const t of ["Srivalli Full Video Song | Pushpa", "Kalaavathi - Lyrical | Sarkaru Vaari Paata"]) assert.ok(isSong(t), t);
  for (const t of ["Movie Songs Audio Jukebox", "Official Trailer Song", "Love Video Songs Back To Back", "Lyrical Song #a #b #c", "Hey Rangule Video Song Promo", "Guliga Lyrical (Kannada)"]) assert.ok(!isSong(t), t);
});
test("reads song and film names", () => {
  assert.deepEqual(names("Kalaavathi - Lyrical Video | Sarkaru Vaari Paata | Mahesh Babu", "L"), { title: "Kalaavathi", artist: "Sarkaru Vaari Paata, L" });
  assert.deepEqual(names("#Uppena | Nee Kannu Neeli Samudram Full Video Song", "L"), { title: "Nee Kannu Neeli Samudram", artist: "Uppena, L" });
});
test("reads a feed and skips shorts", () => { const v = parse(entry("aaaaaaaaaaa", "A &amp; B Video Song | Film") + entry("bbbbbbbbbbb", "C Video Song", "shorts/"), "L"); assert.equal(v.length, 1); assert.equal(v[0].raw, "A & B Video Song | Film"); assert.equal(v[0].views, 500); });
test("trending follows views gained since the last update", () => {
  const v = (yt, views) => ({ yt, raw: `${yt} Video Song | Film`, date: new Date(now - 30 * DAY).toISOString(), views, label: "L" });
  const first = build([v("aaaaaaaaaaa", 3000), v("bbbbbbbbbbb", 900)], [], now - DAY), next = build([v("aaaaaaaaaaa", 3100), v("bbbbbbbbbbb", 5900)], first, now), heat = Object.fromEntries(next.map((s) => [s.yt, s.heat]));
  assert.equal(heat.aaaaaaaaaaa, 100); assert.equal(heat.bbbbbbbbbbb, 5000);
  assert.equal(build([], first, now).length, 2);
});
test("a new date gives a new mix", () => { const pool = Array.from({ length: 95 }, (_, i) => ({ id: "s" + i })), a = pickMix(pool, "2027-01-01"), b = pickMix(pool, "2027-01-02", a.map((t) => t.id)); assert.equal(a.length, 30); assert.equal(b.length, 30); assert.ok(!b.some((t) => a.includes(t))); assert.deepEqual(a, pickMix(pool, "2027-01-01")); });
