"use strict";

const $ = (sel) => document.querySelector(sel);
const state = { avatars: [], videos: [], selected: null, maxChars: 3000, pollTimer: null, recorded: null };

async function api(path, options = {}) {
  const res = await fetch(path, options);
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(body.detail) ? body.detail.map((d) => d.msg).join("; ") : body.detail;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return body;
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value !== null && value !== undefined && value !== false) node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child !== null && child !== undefined) node.append(child.nodeType ? child : document.createTextNode(child));
  }
  return node;
}

function setMsg(node, text, kind = "") {
  node.textContent = text;
  node.className = `msg ${kind}`;
}

// ---- engine status --------------------------------------------------------
async function loadStatus() {
  const badge = $("#engine");
  try {
    const { engine, max_script_chars } = await api("/api/status");
    state.maxChars = max_script_chars;
    if (engine.mode === "mock") {
      badge.textContent = "Demo mode: placeholder voice and video (no AI)";
      badge.className = "engine warn";
    } else if (!engine.musetalk_ready) {
      badge.textContent = "MuseTalk not installed: run scripts/install.sh";
      badge.className = "engine warn";
    } else {
      badge.textContent = `${engine.tts} · ${engine.video_avatars} · photos: ${engine.photo_avatars}`;
      badge.className = "engine ok";
    }
  } catch {
    badge.textContent = "Engine offline";
    badge.className = "engine warn";
  }
}

// ---- avatars --------------------------------------------------------------
async function loadAvatars() {
  state.avatars = await api("/api/avatars");
  if (state.selected && !state.avatars.some((a) => a.id === state.selected)) state.selected = null;
  if (!state.selected && state.avatars.length) state.selected = state.avatars[0].id;
  renderAvatars();
}

function renderAvatars() {
  const grid = $("#avatars");
  grid.replaceChildren();
  if (!state.avatars.length) {
    grid.append(el("p", { class: "empty" }, "No avatars yet. Create your first one below."));
    $("#new-avatar").open = true;
  }
  for (const a of state.avatars) {
    const card = el("button", {
      type: "button", class: "avatar", "aria-pressed": String(a.id === state.selected),
      onclick: () => { state.selected = a.id; renderAvatars(); },
    },
      el("img", { src: `/api/avatars/${a.id}/thumb`, alt: "" }),
      el("div", { class: "meta" }, a.name, el("small", {}, `${a.kind} · voice ${a.voice_seconds}s`)),
    );
    const del = el("button", {
      type: "button", class: "del", "aria-label": `Delete avatar ${a.name}`,
      onclick: async (event) => {
        event.stopPropagation();
        if (!confirm(`Delete the avatar "${a.name}"? Videos already made stay.`)) return;
        await api(`/api/avatars/${a.id}`, { method: "DELETE" });
        await loadAvatars();
      },
    }, "✕");
    card.append(del);
    grid.append(card);
  }
  const chosen = state.avatars.find((a) => a.id === state.selected);
  $("#chosen-avatar").textContent = chosen ? chosen.name : "pick one on the left";
  updateCount();
}

$("#avatar-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const msg = $("#avatar-msg");
  const data = new FormData(form);
  data.delete("consent");
  if (state.recorded && !(form.voice.files && form.voice.files.length)) {
    data.set("voice", state.recorded, "recording.webm");
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setMsg(msg, "Uploading and preparing your avatar…");
  try {
    const avatar = await api("/api/avatars", { method: "POST", body: data });
    form.reset();
    state.recorded = null;
    $("#rec-preview").hidden = true;
    $("#rec-status").textContent = "";
    state.selected = avatar.id;
    setMsg(msg, `Avatar "${avatar.name}" is ready.`, "good");
    await loadAvatars();
  } catch (err) {
    setMsg(msg, err.message, "bad");
  } finally {
    button.disabled = false;
  }
});

// Record a voice sample in the browser.
let recorder = null;
$("#rec-btn").addEventListener("click", async () => {
  const btn = $("#rec-btn");
  const status = $("#rec-status");
  if (recorder && recorder.state === "recording") {
    recorder.stop();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      state.recorded = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      const preview = $("#rec-preview");
      preview.src = URL.createObjectURL(state.recorded);
      preview.hidden = false;
      btn.textContent = "● Record again";
      btn.classList.remove("recording");
      status.textContent = "Recorded. Type exactly what you said below.";
    };
    recorder.start();
    btn.textContent = "■ Stop";
    btn.classList.add("recording");
    status.textContent = "Recording… speak for 5–15 seconds.";
    setTimeout(() => recorder && recorder.state === "recording" && recorder.stop(), 15000);
  } catch {
    status.textContent = "Microphone not available. Upload a voice file instead.";
  }
});

// ---- script ---------------------------------------------------------------
function updateCount() {
  const text = $("#script").value.trim();
  const seconds = Math.round(text.length / 14);
  const over = text.length > state.maxChars;
  $("#count").textContent = `${text.length} / ${state.maxChars} characters · about ${seconds} s`;
  $("#count").style.color = over ? "var(--bad)" : "";
  $("#make-btn").disabled = !text || over || !state.selected;
}
$("#script").addEventListener("input", updateCount);

$("#video-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const msg = $("#video-msg");
  $("#make-btn").disabled = true;
  try {
    await api("/api/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar_id: state.selected, script: form.script.value, title: form.title.value }),
    });
    setMsg(msg, "Added to the queue. It appears below as it renders.", "good");
    form.title.value = "";
    await loadVideos();
  } catch (err) {
    setMsg(msg, err.message, "bad");
  } finally {
    updateCount();
  }
});

// ---- videos ---------------------------------------------------------------
function videoCard(v) {
  const sub = [v.avatar_name, v.duration ? `${v.duration}s` : null,
    v.render_seconds ? `made in ${Math.round(v.render_seconds)}s` : null].filter(Boolean).join(" · ");
  const body = el("div", { class: "body" }, el("h3", {}, v.title), el("div", { class: "sub" }, sub));
  const card = el("article", { class: "video", "data-id": v.id });
  if (v.status === "done") {
    card.append(el("video", { src: v.video_url, poster: v.thumb_url, controls: "", preload: "none" }));
  } else if (v.status === "failed") {
    body.append(el("p", { class: "err" }, `Failed: ${v.error || "unknown error"}`));
  } else {
    const label = v.status === "queued" && v.queue_position ? `Waiting (#${v.queue_position} in line)` : v.step;
    body.append(el("div", { class: "bar", role: "progressbar", "aria-valuenow": v.progress,
      "aria-valuemin": 0, "aria-valuemax": 100 }, el("span", { style: `width:${Math.max(4, v.progress)}%` })),
      el("div", { class: "sub" }, label));
  }
  if (v.status !== "running") {
    const actions = el("div", { class: "actions" });
    if (v.status === "done") actions.append(el("a", { href: v.video_url, download: `${v.title}.mp4` }, "Download MP4"));
    actions.append(el("button", {
      type: "button", class: "ghost",
      onclick: async () => {
        if (!confirm("Delete this video?")) return;
        await api(`/api/videos/${v.id}`, { method: "DELETE" });
        await loadVideos();
      },
    }, "Delete"));
    body.append(actions);
  }
  card.append(body);
  return card;
}

async function loadVideos() {
  state.videos = await api("/api/videos");
  const list = $("#videos");
  // Keep playing <video> elements untouched; re-render only changed cards.
  const existing = new Map([...list.children].map((c) => [c.dataset.id, c]));
  const next = [];
  for (const v of state.videos) {
    const key = `${v.status}|${v.progress}|${v.queue_position}`;
    const old = existing.get(v.id);
    if (old && old.dataset.key === key) next.push(old);
    else {
      const card = videoCard(v);
      card.dataset.key = key;
      next.push(card);
    }
  }
  list.replaceChildren(...next);
  if (!state.videos.length) list.append(el("p", { class: "empty" }, "Videos you make appear here."));
  const busy = state.videos.some((v) => v.status === "queued" || v.status === "running");
  clearTimeout(state.pollTimer);
  if (busy) state.pollTimer = setTimeout(loadVideos, 3000);
}

(async function init() {
  await loadStatus();
  await Promise.all([loadAvatars(), loadVideos()]);
})();
