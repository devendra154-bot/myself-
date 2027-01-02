import * as A from "./api.js";
import * as S from "./store.js";
import * as Q from "./player.js";
import { readTags } from "./tags.js";
import { cover, colour, setOwn } from "./covers.js";
const { P, now } = Q, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const mmss = (s) => (isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const many = (n) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n || 0), songs = (n) => `${n} song${n === 1 ? "" : "s"}`;
const I = (d, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'}><path d="${d}"/></svg>`;
const ico = { down: I("M5 9l7 7 7-7"), play: I("M7 4.5v15l12.5-7.5z", 1), pause: I("M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z", 1), next: I("M5 5v14l10-7zM16.5 5h3v14h-3z", 1), prev: I("M19 5v14L9 12zM4.5 5h3v14h-3z", 1), heart: I("M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"), more: I("M5 12h.01M12 12h.01M19 12h.01"), shuffle: I("M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3"), repeat: I("M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3"), up: I("M6 14l6-6 6 6"), down: I("M6 10l6 6 6-6"), x: I("M6 6l12 12M18 6L6 18") };
const toast = (t) => { const e = $("#toast"); e.textContent = t; e.className = "on"; clearTimeout(toast.t); toast.t = setTimeout(() => (e.className = ""), 3600); };
const INK = ["#F0567A", "#FFD83D", "#37B8C4", "#FF8A3C", "#8E7BEA", "#58B368"], tint = (s) => INK[[...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % INK.length];
const by = (t) => (t.film ? `${t.film}, ${t.artist}` : t.artist);
// The name of the list a song was started from
const from = (b) => { let e = b.closest(".strip, .rows"); while (e && !/^H[12]$/.test(e.tagName)) e = e.previousElementSibling; P.from = (e || $("#page h1"))?.textContent || ""; };
const pics = (x) => [x.art, x.art2, cover(x)].filter(Boolean);
const art = (x, cls = "") => { const [a, ...rest] = pics(x); return `<span class="art ${cls}" style="--c:${tint(x.id)}"><img src="${esc(a)}" data-next="${esc(rest.join(" "))}" alt="" loading="lazy"></span>`; };
// A picture that will not load is replaced by the next one; the last is always drawn here
document.addEventListener("error", (e) => { const i = e.target; if (!i.matches?.(".art img")) return; const [a, ...rest] = i.dataset.next.split(" "); if (a) { i.dataset.next = rest.join(" "); i.src = a; } else i.remove(); }, true);

/* ---- song lists: every list on the page is registered so a tap can queue all of it ---- */
let reg = {}, n = 0; const SONG = new Map();
const put = (l) => { l.forEach((t) => SONG.set(t.id, t)); reg[++n] = l; return n; };
function rows(l, { rank, mine } = {}) {
  const k = put(l);
  return `<ol class="rows${rank ? " rank" : ""}" data-k="${k}">${l.map((t, i) => `<li data-id="${esc(t.id)}" class="${now()?.id === t.id ? "on" : ""}"><button class="go" data-play="${i}" aria-label="Play ${esc(t.title)} by ${esc(t.artist)}">${rank ? `<b>${i + 1}</b>` : ""}${art(t)}<span class="nm"><strong>${esc(t.title)}</strong></span></button>${t.artistId ? `<a class="by" href="#/artist/${esc(t.artistId)}">${esc(t.artist)}</a>` : `<span class="by">${esc(by(t))}</span>`}<span class="len">${t.dur ? mmss(t.dur) : ""}</span><button class="ic like" data-like="${esc(t.id)}" aria-pressed="${S.liked(t.id)}" aria-label="Like ${esc(t.title)}">${ico.heart}</button><button class="ic" data-more="${esc(t.id)}" ${mine ? `data-in="${mine}"` : ""} aria-label="More for ${esc(t.title)}">${ico.more}</button></li>`).join("")}</ol>`;
}
const strip = (l) => { const k = put(l); return `<div class="strip" data-k="${k}">${l.map((t, i) => `<button class="tile" data-play="${i}" data-id="${esc(t.id)}">${art(t, "big")}<em>${ico.play}</em><strong>${esc(t.title)}</strong><span>${esc(by(t))}</span></button>`).join("")}</div>`; };
const cards = (l, kind) => `<div class="strip">${l.map((x) => `<a class="tile ${kind}" href="#/${kind}/${esc(x.id)}">${art(x, "big")}<strong>${esc(x.name)}</strong><span>${kind === "artist" ? `${many(x.fans)} followers` : x.by ? "by " + esc(x.by) : songs(x.tracks.length)}</span></a>`).join("")}</div>`;
const acts = (l) => { const k = put(l); return l.length ? `<button class="btn main" data-all="${k}">${ico.play} Play</button><button class="btn" data-all="${k}" data-sh="1">${ico.shuffle} Shuffle</button>` : ""; };
const head = (t, sub, more = "") => `<div class="head"><h1>${esc(t)}</h1>${sub ? `<p>${sub}</p>` : ""}<div class="row">${more}</div></div>`;

/* ---- pages ---- */
const GENRES = ["Electronic", "Hip-Hop/Rap", "Pop", "R&B/Soul", "Rock", "Alternative", "Ambient", "House", "Lo-Fi", "Jazz", "Classical", "Folk", "Latin", "World", "Devotional", "Acoustic", "Techno", "Reggae"];
const LANGS = ["Hindi", "Tamil", "Punjabi", "Malayalam", "Kannada"];
const chips = (l, to) => `<div class="chips">${l.map((g) => `<a href="#/${to}/${encodeURIComponent(g)}" style="--c:${tint(g)}">${esc(g === "Lo-Fi" ? "Lo-fi" : g)}</a>`).join("")}</div>`;
const kindName = (k) => ({ Annamayya: "Annamayya keerthanalu", "Classic film": "Classic film songs, 1932 to 1939" })[k] || `${k} songs`;
const dateOf = (d) => new Date(d.day + "T12:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
const PAGES = {
  async ""() {
    const [T, D] = await Promise.allSettled([A.telugu(), A.today()]); if (T.reason && D.reason) throw T.reason; const none = { all: [], mix: [], kinds: [], chart: [], day: A.dayKey() }, te = T.value || none, d = D.value || none; const h = new Date().getHours(), recent = S.lib.history.slice(0, 14);
    const quick = [["telugu", "Telugu today", te.mix[0]], ["telugu-all", "All Telugu songs", te.all[0]], ["mix", "Today's world mix", d.mix[0]], ["top", "Top songs this week", d.chart[0]], ["liked", "Liked songs", S.lib.likes[0]], ["files", "Songs on this device"], ...S.lib.lists.slice(0, 4).map((l) => [`mine/${l.id}`, l.name, l.tracks[0]])];
    const html = `<h1>Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}</h1><div class="quick">${quick.map(([u, t, x]) => `<a href="#/${esc(u)}">${art(x || { id: u })}<strong>${esc(t)}</strong></a>`).join("")}</div>
      ${d.stale ? '<p class="note">Today\'s songs couldn\'t load, so this is the last set you had. <button class="lnk" data-act="again">Try again</button></p>' : ""}
      ${T.value ? `<h2><a href="#/telugu">Telugu songs for ${esc(dateOf({ day: A.dayKey() }))}</a></h2>${strip(te.mix)}${te.kinds.map((k) => `<h2><a href="#/telugu-all/${encodeURIComponent(k)}">${esc(kindName(k))}</a></h2>${strip(A.pickMix(te.all.filter((t) => t.kind === k), A.dayKey() + k).slice(0, 20))}`).join("")}` : `<p class="note">${esc(T.reason.message)}</p>`}
      ${D.value ? `<h2><a href="#/mix">Today's world mix</a></h2>${strip(d.mix)}` : `<p class="note">${esc(D.reason.message)}</p>`}${recent.length ? `<h2><a href="#/history">Played recently</a></h2>${strip(recent)}` : ""}${d.fresh.length ? `<h2>New from independent artists</h2>${strip(d.fresh)}` : ""}<div id="tl"></div>${d.chart.length ? `<h2><a href="#/top">Top songs this week</a></h2>${rows(d.chart.slice(0, 10), { rank: 1 })}` : ""}`;
    return [html, () => A.topLists().then((l) => { if ($("#tl") && l.length) $("#tl").innerHTML = `<h2>Playlists people are playing</h2>${cards(l, "list")}`; }).catch(() => {})];
  },
  async telugu() { const d = await A.telugu(); return [head("Telugu today", `${esc(dateOf({ day: A.dayKey() }))}. ${songs(d.mix.length)}, and a new set tomorrow.`, acts(d.mix)) + rows(d.mix, { rank: 1 })]; },
  async "telugu-all"(k) { const d = await A.telugu(), l = k ? d.all.filter((t) => t.kind === k) : d.all; return [head(k ? kindName(k) : "All Telugu songs", `${songs(l.length)}, from start to end.`, acts(l)) + (k ? rows(l) : d.kinds.map((x) => `<h2><a href="#/telugu-all/${encodeURIComponent(x)}">${esc(kindName(x))}</a></h2>${rows(l.filter((t) => t.kind === x))}`).join(""))]; },
  async mix() { const d = await A.today(); return [head("Today's world mix", `${esc(dateOf(d))}. ${songs(d.mix.length)}, and a new set tomorrow.`, acts(d.mix)) + rows(d.mix, { rank: 1 })]; },
  async top() { const d = await A.today(); return [head("Top songs this week", "What people on Audius are playing", acts(d.chart)) + rows(d.chart, { rank: 1 })]; },
  async search(q) {
    const form = `<form id="find" role="search"><input type="search" id="q" value="${esc(q || "")}" placeholder="Song, artist or playlist" aria-label="Search" autocomplete="off" enterkeyhint="search"></form>`;
    if (!q) return [`<h1>Search</h1>${form}<h2>Telugu</h2><div class="chips"><a href="#/telugu" style="--c:#FFD83D">Telugu today</a><a href="#/telugu-all" style="--c:#8F7AE8">All Telugu songs</a>${["Classic film", "Devotional", "Annamayya", "Folk", "Christian"].map((k) => `<a href="#/telugu-all/${encodeURIComponent(k)}" style="--c:${tint(k)}">${esc(k)}</a>`).join("")}</div><h2>More languages</h2>${chips(LANGS, "search")}<h2>Genres</h2>${chips(GENRES, "genre")}`, () => matchMedia("(hover: hover)").matches && $("#q").focus()];
    const [t, a, l] = (await Promise.allSettled([A.findTracks(q), A.findArtists(q), A.findLists(q)])).map((x) => (x.status === "fulfilled" ? x.value : x.reason)); 
    const words = q.toLowerCase().split(/\s+/), te = await A.telugu().then((d) => (/^telugu( songs?)?$/i.test(q) ? d.mix : d.all.filter((s) => words.every((w) => `${s.title} ${s.artist} ${s.film} ${s.kind}`.toLowerCase().includes(w)))).slice(0, 60)).catch(() => []);
    const has = (x) => Array.isArray(x) && x.length;
    return [`<h1>Search</h1>${form}${has(te) ? `<h2>Telugu songs</h2>${rows(te)}` : t instanceof Error ? `<p class="note">${esc(t.message)}</p>` : ""}${has(t) ? `<h2>From independent artists</h2>${rows(t.slice(0, 20))}` : ""}${has(a) ? `<h2>Artists</h2>${cards(a, "artist")}` : ""}${has(l) ? `<h2>Playlists</h2>${cards(l, "list")}` : ""}${has(te) || has(t) || has(a) || has(l) || t instanceof Error ? "" : `<p class="note">Nothing matches "${esc(q)}". Add songs you own under <a href="#/files">Songs on this device</a>.</p>`}`];
  },
  async genre(g) { const t = await A.trending({ genre: g }); return [head(g, t.length ? "Most played this week" : "Nothing is charting here this week.", acts(t)) + rows(t, { rank: 1 })]; },
  async artist(id) { const [a, t] = await Promise.all([A.getArtist(id), A.artistTracks(id)]); ARTIST = a; return [`<div class="who">${art(a, "big")}${head(a.name, `${many(a.fans)} followers on Audius`, acts(t) + `<button class="btn" data-act="follow" aria-pressed="${S.follows(a.id)}">${S.follows(a.id) ? "Following" : "Follow"}</button>`)}</div>${a.bio ? `<p class="bio">${esc(a.bio)}</p>` : ""}<h2>Songs</h2>${t.length ? rows(t) : '<p class="note">No songs to play yet.</p>'}`]; },
  async list(id) { const [p, t] = await Promise.all([A.getList(id), A.listTracks(id)]); PL = { p, t }; return [`<div class="who">${art(p, "big")}${head(p.name, `By ${esc(p.by)}, ${songs(t.length)}`, acts(t) + '<button class="btn" data-act="copy">Save to your music</button>')}</div>${rows(t)}`]; },
  async track(id) { const t = await A.getTrack(id); return [`<div class="who">${art(t, "big")}${head(t.title, `By <a href="#/artist/${esc(t.artistId)}">${esc(t.artist)}</a>`, acts([t]))}</div>${rows([t])}`]; },
  async library() {
    const L = S.lib; return [`<h1>Your music</h1><div class="shelf"><a href="#/liked"><b>Liked songs</b><span>${songs(L.likes.length)}</span></a><a href="#/files"><b>Songs on this device</b><span>Add music you own</span></a><a href="#/history"><b>History</b><span>${songs(L.history.length)}</span></a></div>
      <h2>Playlists</h2><div class="row"><button class="btn main" data-act="new">New playlist</button></div>${L.lists.length ? cards(L.lists.map((l) => ({ ...l, art: l.tracks.find((t) => t.art)?.art, art2: l.tracks.find((t) => t.art)?.art2 })), "mine") : '<p class="note">Make a playlist, then add songs from the menu next to any song.</p>'}
      ${L.artists.length ? `<h2>Artists you follow</h2>${cards(L.artists, "artist")}` : ""}<h2>Move to another device</h2><p class="note">Your music is saved only in this browser.</p><div class="row"><button class="btn" data-act="backup">Download a backup</button><button class="btn" data-act="restore">Open a backup</button></div>`];
  },
  async liked() { return [head("Liked songs", songs(S.lib.likes.length), acts(S.lib.likes)) + (S.lib.likes.length ? rows(S.lib.likes) : '<p class="note">Tap the heart on any song to keep it here.</p>')]; },
  async history() { return [head("History", "The last 100 songs you played", acts(S.lib.history)) + rows(S.lib.history)]; },
  async mine(id) { const l = S.lib.lists.find((x) => x.id === id); if (!l) throw new Error("That playlist was deleted."); return [head(l.name, songs(l.tracks.length), acts(l.tracks) + `<button class="btn" data-act="rename" data-l="${esc(l.id)}">Rename</button><button class="btn" data-act="drop" data-l="${esc(l.id)}">Delete</button>`) + (l.tracks.length ? rows(l.tracks, { mine: esc(l.id) }) : '<p class="note">This playlist is empty. <a href="#/search">Find songs</a> and add them from the menu next to each one.</p>')]; },
  async files() { const l = (await S.files.all()).map(({ blob, pic, ...t }) => t).reverse(); return [head("Songs on this device", "Add music files you own. They stay in this browser and play without internet.", `<button class="btn main" data-act="add">Add songs</button>` + acts(l).replace(" main", "")) + rows(l)]; },
};
let ARTIST, PL, turn = 0;
async function route(soft) {
  const [name = "", ...rest] = location.hash.replace(/^#\/?/, "").split("/"), my = ++turn, pg = $("#page"); let arg = rest.join("/"); try { arg = decodeURIComponent(arg); } catch {}
  $$("[data-nav]").forEach((a) => a.toggleAttribute("aria-current", a.dataset.nav === (["liked", "files", "history", "mine"].includes(name) ? "library" : name === "genre" ? "search" : ["mix", "top", "telugu", "telugu-all"].includes(name) ? "" : name)));
  const wait = setTimeout(() => my === turn && !soft && (pg.innerHTML = '<div class="wait" role="status">Loading songs</div>'), 150); if (!soft) { reg = {}; n = 0; }
  try { const [html, then] = await (PAGES[name] || PAGES[""])(arg); if (my !== turn) return; pg.innerHTML = html; if (!soft) scrollTo(0, 0); then?.(); } catch (e) { if (my === turn) pg.innerHTML = `<h1>Couldn't load this</h1><p class="note">${esc(e.message)}</p><button class="btn main" data-act="again">Try again</button>`; } finally { clearTimeout(wait); }
}
const side = () => { const c = S.lib.lists.map((l) => ({ u: `mine/${l.id}`, id: l.id, t: l.name, s: `Playlist, ${songs(l.tracks.length)}`, a: l.tracks.find((t) => t.art) })), a = S.lib.artists.map((x) => ({ u: `artist/${x.id}`, id: x.id, t: x.name, s: "Artist", a: x, o: 1 })); $("#lists").innerHTML = `<div class="lh"><h2><a href="#/library">Your library</a></h2><button class="ic" data-act="new" aria-label="New playlist">${I("M12 5v14M5 12h14")}</button></div>` + [{ u: "liked", id: "liked", t: "Liked songs", s: songs(S.lib.likes.length), a: S.lib.likes[0] }, ...c, ...a].map((x) => `<a href="#/${esc(x.u)}">${art(x.a || { id: x.id }, x.o ? "o" : "")}<span><strong>${esc(x.t)}</strong><small>${esc(x.s)}</small></span></a>`).join(""); };

/* ---- the deck: a cassette whose tape really moves with the song ---- */
function deck() {
  const t = now(), d = $("#deck"), open = d.classList.contains("open"); document.body.classList.toggle("has", !!t);
  if (!t) { d.innerHTML = '<div class="empty"><b>Nothing playing</b><p>Pick any song and the tape starts here.</p></div>'; return; }
  const up = P.queue.slice(P.at + 1, P.at + 41), f = document.activeElement?.dataset?.d, scr = $("#up")?.scrollTop || 0;
  d.style.setProperty("--tone", colour(t) || `color-mix(in srgb, ${tint(t.id)} 45%, #14172A)`);
  d.innerHTML = `<button class="grab" data-d="open" aria-expanded="${open}" aria-label="${open ? "Close player" : "Open player"}">${open ? `${ico.down}<span>Playing from<b>${esc(P.from || (t.file ? "Songs on this device" : t.src ? "Telugu songs" : "Your queue"))}</b></span>` : "Open player"}</button>${open ? `<button class="ic dots" data-more="${esc(t.id)}" aria-label="More for this song">${ico.more}</button>` : ""}
  <div class="tt">${art(t)}<div><strong>${esc(t.title)}</strong>${t.artistId ? `<a href="#/artist/${esc(t.artistId)}">${esc(t.artist)}</a>` : `<span>${esc(t.artist)}</span>`}</div><button class="ic like" data-like="${esc(t.id)}" aria-pressed="${S.liked(t.id)}" aria-label="Like this song">${ico.heart}</button></div>
  <div class="mid"><div class="bar"><input type="range" id="pos" min="0" max="1000" value="0" aria-label="Position in song"><span id="t0">0:00</span><span id="t1">${mmss(t.dur)}</span></div>
  <div class="keys"><button class="ic" data-d="shuffle" aria-pressed="${P.shuffle}" aria-label="Shuffle">${ico.shuffle}</button><button class="ic" data-d="prev" aria-label="Previous">${ico.prev}</button><button class="pp" data-d="toggle" aria-label="${P.playing ? "Pause" : "Play"}">${P.playing ? ico.pause : ico.play}</button><button class="ic" data-d="next" aria-label="Next">${ico.next}</button><button class="ic${P.repeat === "one" ? " one" : ""}" data-d="repeat" aria-pressed="${P.repeat !== "off"}" aria-label="Repeat: ${P.repeat}">${ico.repeat}</button></div></div>
  <div class="ext"><button class="lnk pn" data-d="panel" aria-pressed="${!document.body.classList.contains("nop")}">Queue</button><label>Volume <input type="range" id="vol" min="0" max="100" value="${Math.round(P.audio.volume * 100)}"></label><button class="lnk" data-d="sleep">${P.sleep ? "Stops at " + new Date(P.sleep).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "Sleep timer"}</button></div>
  <div class="now"><div class="cover${P.playing ? " run" : ""}">${art(t, "big")}</div>
<div class="q"><div class="qh"><h2>Next up</h2><label><input type="checkbox" id="rad" ${P.radio ? "checked" : ""}> Keep playing similar songs</label></div><ol id="up">${up.map((x, i) => { const j = P.at + 1 + i; return `<li><button data-jump="${j}"><strong>${esc(x.title)}</strong><span>${esc(x.artist)}</span></button><button class="ic" data-mv="${j}" aria-label="Move ${esc(x.title)} up" ${i ? "" : "disabled"}>${ico.up}</button><button class="ic" data-rm="${j}" aria-label="Remove ${esc(x.title)}">${ico.x}</button></li>`; }).join("") || "<li class=\"none\">Nothing queued.</li>"}</ol></div></div>`;
  $("#up").scrollTop = scr; if (f) $(`[data-d="${f}"]`, d)?.focus(); time(); document.title = P.playing ? `${t.title}, ${t.artist}` : "Paata: full Telugu songs, every day"; $$("[data-id]").forEach((e) => e.classList.toggle("on", e.dataset.id === t.id));
}
let drag = false;
function time() { const t = now(); if (!t || !$("#pos")) return; const D = isFinite(P.audio.duration) && P.audio.duration ? P.audio.duration : t.dur || 1, cur = P.audio.src ? P.audio.currentTime : S.load("pos", 0), p = Math.min(1, cur / D); if (!drag) { $("#pos").value = p * 1000; $("#pos").style.setProperty("--p", p * 100 + "%"); $("#pos").setAttribute("aria-valuetext", mmss(cur)); $("#t0").textContent = mmss(cur); $("#t1").textContent = mmss(D); } $("#deck").style.setProperty("--p", p * 100 + "%"); }

/* ---- dialogs ---- */
const dlg = $("#dlg"); let back; const show = (h) => { if (!dlg.open) back = document.activeElement; dlg.innerHTML = h + '<button class="ic shut" data-x aria-label="Close">' + ico.x + "</button>"; if (!dlg.open) dlg.showModal(); }; dlg.onclose = () => back?.isConnected && back.focus();
const askName = (title, val, btn) => new Promise((ok) => { show(`<form id="nf"><h2>${esc(title)}</h2><input id="nn" maxlength="80" value="${esc(val)}" aria-label="Playlist name" required><div class="row"><button class="btn main">${btn}</button></div></form>`); $("#nn").select(); let v = null; $("#nf").onsubmit = (e) => { e.preventDefault(); v = $("#nn").value.trim(); if (v) dlg.close(); }; dlg.addEventListener("close", () => ok(v), { once: true }); });
function menu(id, inn) { const t = SONG.get(id) || P.queue.find((x) => x.id === id); if (!t) return; show(`<h2>${esc(t.title)}</h2><p>${esc(t.artist)}</p><div class="menu"><button data-m="next">Play next</button><button data-m="last">Add to queue</button><button data-m="add">Add to playlist</button>${inn ? '<button data-m="out">Remove from this playlist</button>' : ""}${t.artistId ? '<button data-m="artist">Go to artist</button>' : ""}${t.file ? '<button data-m="kill">Delete from this device</button>' : `<button data-m="share">Copy link</button><a href="${t.src ? esc(t.link) : "https://audius.co" + esc(t.link)}" target="_blank" rel="noopener">${t.src ? "About this recording" : "See on Audius"}</a>`}</div>`);
  $(".menu").onclick = async (e) => { const m = e.target.dataset.m; if (!m) return; if (m === "add") return pickList(t); dlg.close();
    if (m === "next") { Q.addNext(t); toast("Plays next."); } if (m === "last") { Q.addLast(t); toast("Added to the queue."); } if (m === "artist") location.hash = `#/artist/${t.artistId}`;
    if (m === "out") { const l = S.lib.lists.find((x) => x.id === inn); l.tracks = l.tracks.filter((x) => x.id !== id); S.changed(); toast(`Removed from ${l.name}.`); }
    if (m === "share") { const u = location.href.split("#")[0] + "#/track/" + t.id; try { await navigator.clipboard.writeText(u); toast("Link copied."); } catch { toast(u); } }
    if (m === "kill") { await S.files.drop(id); S.forget(id); toast("Deleted from this device."); route(true); } }; }
function pickList(t) { show(`<h2>Add to playlist</h2><div class="menu"><button data-nl>New playlist</button>${S.lib.lists.map((l) => `<button data-l="${esc(l.id)}">${esc(l.name)}</button>`).join("")}</div>`); $(".menu").onclick = async (e) => { const b = e.target.closest("button"); if (!b) return; dlg.close(); let l = S.lib.lists.find((x) => x.id === b.dataset.l); if (!l) { const v = await new Promise((r) => setTimeout(() => askName("New playlist", "", "Create").then(r))); if (!v) return; l = S.newList(v); } toast(S.addTo(l, t) ? `Added to ${l.name}.` : `Already in ${l.name}.`); }; }
const pickFile = (accept, multiple) => new Promise((ok) => { const i = Object.assign(document.createElement("input"), { type: "file", accept, multiple }); i.onchange = () => ok([...i.files]); i.click(); });
const length = (b) => new Promise((ok) => { const a = new Audio(), u = URL.createObjectURL(b), end = (v) => { URL.revokeObjectURL(u); ok(v); }; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(0); a.src = u; });
const ACT = {
  again: () => route(), async new() { const v = await askName("New playlist", "", "Create"); if (v) location.hash = `#/mine/${S.newList(v).id}`; },
  async rename(b) { const l = S.lib.lists.find((x) => x.id === b.dataset.l), v = await askName("Rename playlist", l.name, "Rename"); if (v) { l.name = v; S.changed(); } },
  drop(b) { const l = S.lib.lists.find((x) => x.id === b.dataset.l); show(`<h2>Delete ${esc(l.name)}?</h2><p>The songs stay available. Only this playlist goes.</p><div class="row"><button class="btn main" id="yes">Delete playlist</button></div>`); $("#yes").onclick = () => { dlg.close(); location.hash = "#/library"; S.dropList(l.id); toast("Playlist deleted."); }; },
  follow() { toast(S.toggleArtist({ id: ARTIST.id, name: ARTIST.name, art: ARTIST.art, art2: ARTIST.art2, fans: ARTIST.fans }) ? `Following ${ARTIST.name}.` : `Unfollowed ${ARTIST.name}.`); route(true); },
  copy() { const l = S.newList(PL.p.name); l.tracks = [...PL.t]; S.changed(); toast("Saved to your music."); },
  backup() { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([S.backup()], { type: "application/json" })), download: `paata-${A.dayKey()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  async restore() { const [f] = await pickFile(".json"); if (!f) return; try { S.restore(await f.text()); toast("Backup added to your music."); } catch { toast("That file isn't a Paata backup."); } },
  async add() { const fs = await pickFile("audio/*", true); let ok = 0, full = false; for (const f of fs) { const d = await length(f); if (!d) continue; const [a, b] = f.name.replace(/\.[^.]+$/, "").split(/\s+-\s+/); const g = await f.arrayBuffer().then(readTags).catch(() => ({})), id = "f-" + S.uid(); try { await S.files.put({ id, title: g.title || b || a, artist: g.artist || (b ? a : "On this device"), film: g.film || "", dur: d, file: true, blob: f, pic: g.pic || null }); if (g.pic) setOwn(id, g.pic); ok++; } catch { full = true; break; } } toast(full ? `Added ${songs(ok)}. This browser has no room for more.` : ok === fs.length ? `Added ${songs(ok)}.` : `Added ${songs(ok)}. ${fs.length - ok} couldn't be played by this browser.`); route(true); },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button, a, [data-x]"); if (!b) { if (e.target === dlg) dlg.close(); return; } const d = b.dataset;
  if ("x" in d) return dlg.close();
  if (d.play) { const l = reg[b.closest("[data-k]").dataset.k], t = l[+d.play]; if (now()?.id === t.id && P.audio.src) return Q.toggle(); from(b); return Q.playList(l, +d.play); }
  if (d.all) { from(b); return Q.playList(reg[d.all], 0, { shuffle: !!d.sh }); }
  if (d.like) { const t = SONG.get(d.like) || P.queue.find((x) => x.id === d.like), on = S.toggleLike(t); $$(`[data-like="${CSS.escape(t.id)}"]`).forEach((x) => x.setAttribute("aria-pressed", on)); return toast(on ? "Added to Liked songs." : "Removed from Liked songs."); }
  if (d.more) return menu(d.more, d.in); if (d.jump) return Q.jump(+d.jump); if (d.rm) return Q.remove(+d.rm); if (d.mv) return Q.move(+d.mv, -1);
  if (d.d === "open") { const o = $("#deck").classList.toggle("open"); document.body.classList.toggle("lock", o); return deck(); }
  if (d.d === "panel") { document.body.classList.toggle("nop"); return deck(); }
  if (d.d === "sleep") { show(`<h2>Sleep timer</h2><p>Music stops by itself.</p><div class="menu">${[15, 30, 45, 60].map((m) => `<button data-s="${m}">In ${m} minutes</button>`).join("")}${P.sleep ? '<button data-s="0">Turn off</button>' : ""}</div>`); $(".menu").onclick = (x) => { if (x.target.dataset.s) { Q.sleep(+x.target.dataset.s); dlg.close(); } }; return; }
  if (d.d) return Q[d.d](); if (d.act) return ACT[d.act](b);
  if (b.closest("#deck") && b.tagName === "A") { $("#deck").classList.remove("open"); document.body.classList.remove("lock"); deck(); }
});
document.addEventListener("submit", (e) => { if (e.target.id === "find") { e.preventDefault(); const q = $("#q").value.trim(); location.hash = q ? `#/search/${encodeURIComponent(q)}` : "#/search"; } });
document.addEventListener("input", (e) => { if (e.target.id === "pos") { drag = true; e.target.style.setProperty("--p", e.target.value / 10 + "%"); $("#t0").textContent = mmss((e.target.value / 1000) * (P.audio.duration || now().dur)); } if (e.target.id === "vol") P.audio.volume = e.target.value / 100; });
document.addEventListener("change", (e) => { if (e.target.id === "pos") { drag = false; Q.seek((e.target.value / 1000) * P.audio.duration); } if (e.target.id === "vol") Q.volume(e.target.value / 100); if (e.target.id === "rad") Q.radio(); });
document.addEventListener("keydown", (e) => { if (e.target.closest("input, textarea, dialog") || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === " " && !e.target.closest("button, a")) { e.preventDefault(); Q.toggle(); } else if (k === "n") Q.next(); else if (k === "p") Q.prev(); else if (k === "s") Q.shuffle(); else if (k === "/") { e.preventDefault(); location.hash = "#/search"; setTimeout(() => $("#q")?.focus(), 60); } });
addEventListener("deck", deck); addEventListener("time", time); addEventListener("say", (e) => toast(e.detail)); addEventListener("full", () => toast("This browser is out of space, so that wasn't saved."));
addEventListener("library", () => { side(); if (/^#\/(library|liked|mine)/.test(location.hash)) route(true); });
addEventListener("hashchange", () => route());
// A new day brings a new mix, even if the page was left open.
let day = A.dayKey(); const roll = () => { if (A.dayKey() !== day) { day = A.dayKey(); if (/^#?\/?$/.test(location.hash)) route(true); } }; setInterval(roll, 6e4); document.addEventListener("visibilitychange", () => !document.hidden && roll());
side(); deck(); route();
S.files.all().then((l) => { const c = l.filter((f) => f.pic); c.forEach((f) => setOwn(f.id, f.pic)); if (c.length) { deck(); route(true); } }).catch(() => {});
