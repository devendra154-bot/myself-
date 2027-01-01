import { $, $$, esc, toast, dialog, PLAY, STOP } from "./ui.js";
import { get, put, kvGet, kvPut } from "./store.js";
import { Player, RATIOS } from "./render.js";
import { voices } from "./voice.js";
import * as A from "./agent.js";
import { exportDialog } from "./editor.js";

// Briefs waiting to be worked on, keyed by video id.
export const inbox = new Map();
const titleOf = (s) => s.elements.find((e) => e.type === "text");

async function chooseWriter() {
  const saved = await kvGet("writer"); if (saved) return saved;
  const gpu = await navigator.gpu?.requestAdapter().catch(() => null), able = !!gpu?.features.has("shader-f16");
  return new Promise((ok) => {
    const d = dialog(`<h2>Who should write the script?</h2><p>Both are free and need no account.</p>
      <button class="choice" data-w="smart"${able ? "" : " disabled"}><b>Smart writer</b><span>Writes a full script from one sentence. Needs a one-time 1.2 GB download, then runs on this computer.${able ? "" : " Not available here: it needs a graphics card this browser can use."}</span></button>
      <button class="choice" data-w="quick"><b>Quick writer</b><span>No download. Arranges the facts you give it into a simple script, so write a few sentences.</span></button>`);
    let w = null; d.addEventListener("click", (e) => { const b = e.target.closest("[data-w]"); if (b) { w = b.dataset.w; d.close(); } }); d.addEventListener("close", async () => { if (w) await kvPut("writer", w); ok(w); });
  });
}

export async function agentPage(root, id, app) {
  let p = await get("projects", id), dead = false, busy = false, plan = null; const fresh = inbox.get(id); inbox.delete(id);
  if (!p && !fresh) { root.innerHTML = '<div class="wrap"><h1>This plan is gone</h1><p>It was closed before the script was ready. <a href="#/">Describe your video again</a></p></div>'; return () => {}; }
  const log = p?.agent?.log || [{ who: "you", text: fresh.text }]; let brief = p?.agent?.brief || A.readBrief(fresh.text, fresh.opt);
  root.innerHTML = `<div class="ag"><section class="talk" aria-label="Conversation"><div class="log" id="log" aria-live="polite"></div><form id="note"><textarea id="msg" rows="2" aria-label="Your note" placeholder="Ask for a change, like “make scene 2 shorter” or “use Rohan”"></textarea><button class="btn main">Send</button></form></section>
    <section class="board" aria-label="Storyboard"><div class="show" id="show" hidden><canvas></canvas><div class="row"><button class="round" id="pl" aria-label="Play">${PLAY}</button><span id="len"></span><span class="push row"><a class="btn" id="ed">Edit in detail</a><button class="btn main" id="mk">Make MP4</button></span></div></div><div id="sb"></div></section></div>`;
  const cv = $("#show canvas", root), player = new Player(cv, (t, end) => { if (end) stop(); });
  const stop = () => { player.stop(); $("#pl", root).innerHTML = PLAY; $("#pl", root).setAttribute("aria-label", "Play"); still(); };
  const still = () => { if (plan) { player.plan = plan; player.t = Math.min(plan.scenes[0].dur - 0.1, 1.6); player.draw(); } };
  const draw = () => { const l = $("#log", root); if (!l) return; l.innerHTML = log.map((m) => `<div class="m ${m.who}">${m.html || esc(m.text)}</div>`).join(""); l.scrollTop = l.scrollHeight; };
  const say = (who, text) => { const m = { who, text }; log.push(m); draw(); return m; };
  const step = (text) => { const m = say("step", text); return (t, done) => { m.text = t; if (done) m.who = "done"; draw(); }; };
  const keep = async () => { p.agent = { brief, log: log.map(({ who, text }) => ({ who: who === "step" ? "done" : who, text })).slice(-80) }; p.updated = Date.now(); await put("projects", p); };
  const setBusy = (b) => { busy = b; for (const x of $$("#note button, #mk, #pl, .sbx textarea, .sbx input", root)) x.disabled = b; if (b) player.stop(); };

  function board() {
    const sb = $("#sb", root); $("#show", root).hidden = !plan; const [w, h] = RATIOS[p.ratio], k = 1000 / Math.max(w, h); cv.width = w * k; cv.height = h * k; if (plan) { still(); $("#len", root).textContent = `${Math.round(plan.dur)} seconds, ${p.scenes.length} scenes`; }
    sb.innerHTML = p.scenes.map((s, i) => `<div class="sbx"><canvas data-t="${i}"></canvas><div><label class="field"><span>Scene ${i + 1} title</span><input type="text" data-ti="${i}" value="${esc(titleOf(s)?.text || "")}"></label><label class="field"><span>Spoken</span><textarea rows="3" data-sa="${i}">${esc(s.script)}</textarea></label></div></div>`).join("");
    if (plan) import("./render.js").then(({ drawScene }) => $$("[data-t]", sb).forEach((c, i) => { const P = plan.scenes[i], H = 190; c.height = H; c.width = (H * w) / h; drawScene(c.getContext("2d"), P, c.width, H, P.dur - 0.05, { ...p, captions: false }); }));
  }
  async function rehearse(why) {
    const s = step(why || "Recording the voice and timing the scenes");
    const r = await A.rehearse(p, app.presenters(), { seconds: brief.seconds, onStep: (i, n) => s(`Recording the voice, scene ${i + 1} of ${n}`) }); if (dead) return;
    plan = r.plan; s(`Voice recorded: ${Math.round(plan.dur)} seconds in total.`, true); for (const n of r.notes) say("done", n); board(); await keep();
  }
  async function write(prompt) {
    const load = step("Waking up the writer"); let w = null, got = "";
    let out; try { out = await A.think(prompt, { max: 90 + brief.scenes * 75, onLoad: (x, mb) => load(`Downloading the writer: ${Math.round(x * 100)}% of ${mb} MB. This only happens once.`), onPart: (t) => { if (!w) { load("The writer is ready.", true); w = step("Writing"); } got += t; w("Writing: " + got.replace(/(TITLE|SAY):/g, "").replace(/\s+/g, " ").slice(-130)); } }); } catch (e) { (w || load)("The AI writer could not finish.", true); throw e; }
    w?.("Script written.", true); const c = A.honest(A.parseScenes(out), brief); if (c.cut) say("done", `Removed ${c.cut} sentence${c.cut > 1 ? "s" : ""} with claims your request didn't mention.`); return c.scenes;
  }
  async function begin() {
    setBusy(true);
    try {
      const b = brief; say("done", `Brief: ${b.kind === "explainer" ? "an explainer" : "a " + b.kind} about ${b.topic}${b.audience ? `, for ${b.audience}` : ""}. About ${Math.round(b.seconds)} seconds, ${{ "16:9": "wide", "9:16": "tall", "1:1": "square" }[b.ratio]}, ${b.tone} tone.`);
      let scripts = null, quick = false;
      if (b.lang !== "en") { scripts = A.splitReady(b.raw); say("bot", "I can only write in English, so I've used your words as the script, one scene per paragraph."); }
      else {
        const w = fresh.writer || (await chooseWriter()); if (dead) return; if (!w) { inbox.set(id, fresh); location.hash = "#/"; return; }
        if (w === "smart") try { scripts = await write(A.writerPrompt(b)); if (scripts.length < 2) { say("done", "The first draft was too thin, so I used the quick writer."); scripts = null; } } catch (e) { if (dead) return; say("bot", e.message); await kvPut("writer", null); }
        if (!scripts) { const q = A.quickWrite(b); scripts = q.scenes; quick = true; say("done", "Script arranged."); if (q.thin) say("bot", "Your request had no details, so the script is short. Tell me the facts to include, or edit the scenes here."); }
      }
      if (dead) return; p = A.direct(scripts, b); p.id = id; p.agent = { brief, log: [] }; say("done", `Storyboard ready: ${p.scenes.length} scenes presented by ${app.presenters().find((x) => x.id === p.scenes[0].avatar.id)?.name}.`); if (quick) brief.seconds = 0;
      board(); await keep(); await rehearse(); if (dead) return;
      say("bot", "Here's the storyboard. Play it, change any line, or tell me what to fix. When you're happy, press Make MP4."); await keep();
    } catch (e) { if (!dead) say("bot", e.message); } finally { if (!dead) setBusy(false); }
  }
  const redirect = (scripts, ratio) => { brief.ratio = ratio || p.ratio; const s0 = p.scenes[0], n = A.direct(scripts, brief, { presenter: s0.avatar.id, voice: s0.voice.id }); n.scenes.forEach((s) => (s.voice = { ...s0.voice })); Object.assign(p, { ratio: n.ratio, scenes: n.scenes }); };
  const scripts = () => p.scenes.map((s) => ({ title: titleOf(s)?.text || "", say: s.script }));
  async function note(msg) {
    say("you", msg); setBusy(true);
    try {
      const r = A.readNote(msg, p, app.presenters());
      if (r.miss) return say("bot", r.miss); if (r.approve) { await keep(); setBusy(false); return make(); }
      if (r.reshape) { redirect(scripts(), r.reshape); r.does.push(`The video is now ${{ "16:9": "wide", "9:16": "tall", "1:1": "square" }[r.reshape]}, with every scene laid out again.`); }
      if (r.length || r.rewrite) {
        const smart = (await kvGet("writer")) === "smart" && brief.lang === "en";
        if (smart) { const out = await write(A.notePrompt(p, { ...brief, raw: brief.raw + " " + msg }, msg, r.idx, r.length)); if (dead) return; if (!out.length) return say("bot", "That rewrite didn't come out right, so nothing was changed. Try saying it another way, or edit the line yourself."); const all = scripts(); if (r.idx == null) redirect(out); else { all[r.idx] = { title: out[0].title || all[r.idx].title, say: out[0].say }; const keepS = p.scenes; redirect(all); p.scenes = p.scenes.map((s, i) => (i === r.idx ? s : keepS[i])); } r.does.push(r.idx == null ? "Rewrote the script." : `Rewrote scene ${r.idx + 1}.`); if (r.length) brief.seconds = 0; }
        else if (r.length < 1) { p.scenes.forEach((s, i) => { if (r.idx == null || r.idx === i) s.script = A.trim(s.script); }); brief.seconds = 0; r.does.push("Shortened the script."); }
        else return say("bot", "I can't do that one with the quick writer. I can change the presenter, voice speed, music, captions, background or shape, remove a scene, shorten the script, or set a line with: scene 2 say “…”. For rewrites, switch to the smart writer below the script box on Home.");
      }
      say("done", r.does.join(" ")); board(); await rehearse("Updating the voice and timing"); if (!dead) say("bot", "Done. Anything else?"); await keep();
    } catch (e) { if (!dead) say("bot", e.message); } finally { if (!dead) setBusy(false); }
  }
  const make = () => { stop(); exportDialog(p, app, { flush: keep }); };
  $("#note", root).onsubmit = (e) => { e.preventDefault(); const m = $("#msg", root), t = m.value.trim(); if (!t || busy || !p) return; m.value = ""; note(t); };
  $("#msg", root).onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#note", root).requestSubmit(); } };
  $("#pl", root).onclick = async () => { if (player.playing) return stop(); if (!plan) return; await player.play(plan, 0); $("#pl", root).innerHTML = STOP; $("#pl", root).setAttribute("aria-label", "Stop"); };
  $("#mk", root).onclick = make; $("#ed", root).href = `#/edit/${id}`;
  let t; $("#sb", root).onchange = (e) => { const d = e.target.dataset; if (d.ti) { const x = titleOf(p.scenes[d.ti]); if (x) x.text = e.target.value; } if (d.sa) p.scenes[d.sa].script = e.target.value; clearTimeout(t); t = setTimeout(async () => { if (busy) return; setBusy(true); try { brief.seconds = 0; await rehearse("Updating your change"); } catch (x) { say("bot", x.message); } finally { setBusy(false); } }, 300); };
  draw(); if (p) { board(); setBusy(true); A.rehearse(p, app.presenters(), {}).then((r) => { if (!dead) { plan = r.plan; board(); } }).catch((e) => !dead && say("bot", e.message)).finally(() => !dead && setBusy(false)); } else begin();
  return () => { dead = true; player.stop(); if (busy) A.stopThinking(); };
}
