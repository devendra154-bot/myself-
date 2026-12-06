// DevInventor Voice Studio: browser side. All provider calls go through our own server.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const state = { info: null, voices: {}, ttsProvider: "sarvam", sttProvider: "sarvam", code: localStorage.getItem("vs_code") || "" };

  const SAMPLES = {
    te: "నమస్కారం! మా కొత్త వాయిస్ స్టూడియోకి స్వాగతం. ఇక్కడ మీరు టైప్ చేసిన ఏ మాటైనా సహజమైన గొంతుతో వినవచ్చు.",
    hi: "नमस्ते! हमारे वॉइस स्टूडियो में आपका स्वागत है। आप जो भी लिखेंगे, वह एक प्राकृतिक आवाज़ में सुनाई देगा।",
    en: "Hello! Welcome to Voice Studio. Anything you type here can be heard in a natural, human-sounding voice.",
    ta: "வணக்கம்! எங்கள் வாய்ஸ் ஸ்டுடியோவிற்கு வரவேற்கிறோம்.",
    kn: "ನಮಸ್ಕಾರ! ನಮ್ಮ ವಾಯ್ಸ್ ಸ್ಟುಡಿಯೋಗೆ ಸ್ವಾಗತ.",
  };

  // ---------- API ----------
  async function api(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (state.code) headers["x-access-code"] = state.code;
    if (opts.json) { headers["content-type"] = "application/json"; opts.body = JSON.stringify(opts.json); }
    const res = await fetch(path, { method: opts.body ? "POST" : "GET", ...opts, headers });
    if (res.status === 401) {
      const data = await res.json().catch(() => ({}));
      if (data.needsCode && (await askCode())) return api(path, opts);
      throw new Error(data.error || "Not allowed");
    }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Error ${res.status}`);
    return res;
  }
  function askCode() {
    return new Promise((done) => {
      const dlg = $("#codeDlg");
      $("#codeInput").value = "";
      dlg.showModal();
      dlg.addEventListener("close", () => {
        const v = $("#codeInput").value.trim();
        if (dlg.returnValue === "ok" && v) { state.code = v; localStorage.setItem("vs_code", v); done(true); } else done(false);
      }, { once: true });
    });
  }

  // ---------- Tabs ----------
  $$(".tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  function showTab(name) {
    $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    $$(".panel").forEach((p) => p.classList.toggle("on", p.id === `tab-${name}`));
    if (name === "history") renderHistory();
    history.replaceState(null, "", `#${name}`);
  }

  // ---------- Setup ----------
  async function init() {
    try {
      state.info = await (await fetch("/api/info")).json();
    } catch {
      $("#providerStatus").textContent = "Server is not reachable.";
      return;
    }
    const { providers, languages } = state.info;
    $("#providerStatus").innerHTML = `<div><span class="dot ${providers.sarvam ? "on" : ""}"></span>Sarvam ${providers.sarvam ? "connected" : "not set up"}</div>
      <div><span class="dot ${providers.elevenlabs ? "on" : ""}"></span>ElevenLabs ${providers.elevenlabs ? "connected" : "not set up"}</div>`;
    const opts = languages.map((l) => `<option value="${l.code}">${l.native}${l.native !== l.name ? ` · ${l.name}` : ""}</option>`).join("");
    $("#ttsLang").innerHTML = opts;
    $("#dubLang").innerHTML = opts;
    $("#sttLang").insertAdjacentHTML("beforeend", opts);
    $("#dubLang").value = "te";

    for (const id of ["#ttsProvider", "#sttProvider"]) {
      $$(`${id} button`).forEach((b) => { b.disabled = !providers[b.dataset.p]; });
    }
    const first = providers.sarvam ? "sarvam" : "elevenlabs";
    setSeg("#ttsProvider", first); state.ttsProvider = first;
    setSeg("#sttProvider", first); state.sttProvider = first;
    renderSamples();
    if (providers.sarvam || providers.elevenlabs) await loadVoices(first);
    if (providers.sarvam) fillVoiceSelect("#dubVoice", state.voices.sarvam || []);
    const tab = location.hash.slice(1);
    if ($(`#tab-${tab}`)) showTab(tab);
  }
  function setSeg(id, p) { $$(`${id} button`).forEach((b) => b.classList.toggle("on", b.dataset.p === p)); }

  async function loadVoices(provider) {
    if (!state.voices[provider]) {
      try {
        const data = await (await api(`/api/voices?provider=${provider}`)).json();
        state.voices[provider] = data.voices;
      } catch (e) { $("#ttsErr").textContent = e.message; state.voices[provider] = []; }
    }
    if (provider === state.ttsProvider) fillVoiceSelect("#ttsVoice", state.voices[provider]);
  }
  function fillVoiceSelect(sel, voices) {
    const group = (label, list) => list.length ? `<optgroup label="${label}">${list.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("")}</optgroup>` : "";
    const cloned = voices.filter((v) => v.cloned), f = voices.filter((v) => !v.cloned && v.gender === "female"), m = voices.filter((v) => !v.cloned && v.gender === "male");
    const other = voices.filter((v) => !v.cloned && v.gender !== "female" && v.gender !== "male");
    $(sel).innerHTML = group("My cloned voices", cloned) + group("Female", f) + group("Male", m) + group("Other", other) || `<option value="">No voices</option>`;
  }

  // ---------- Text to speech ----------
  const ttsText = $("#ttsText");
  ttsText.addEventListener("input", () => { $("#ttsCount").textContent = `${ttsText.value.length} / 2500`; });
  $("#ttsSpeed").addEventListener("input", (e) => { $("#speedVal").textContent = `${Number(e.target.value).toFixed(1)}×`; });
  $("#ttsLang").addEventListener("change", renderSamples);
  $$("#ttsProvider button").forEach((b) => b.addEventListener("click", () => {
    state.ttsProvider = b.dataset.p; setSeg("#ttsProvider", b.dataset.p); $("#ttsErr").textContent = ""; loadVoices(b.dataset.p);
  }));
  function renderSamples() {
    const lang = $("#ttsLang").value;
    $("#samples").innerHTML = SAMPLES[lang] ? `<button type="button">Try a sample</button>` : "";
    const b = $("#samples button");
    if (b) b.onclick = () => { ttsText.value = SAMPLES[lang]; ttsText.dispatchEvent(new Event("input")); };
  }

  async function generate({ text, language, voice, provider, speed, btn, errEl }) {
    errEl.textContent = "";
    const label = btn.innerHTML;
    btn.disabled = true; btn.textContent = "Generating…";
    try {
      const res = await api("/api/tts", { json: { text, language, voice, provider, speed } });
      const blob = await res.blob();
      saveHistory({ text, language, voice, provider, blob });
      return blob;
    } catch (e) { errEl.textContent = e.message; return null; }
    finally { btn.disabled = false; btn.innerHTML = label; }
  }
  function play(blob, audioSel, linkSel, boxSel) {
    const url = URL.createObjectURL(blob);
    $(audioSel).src = url; $(linkSel).href = url;
    $(linkSel).download = `voice-${Date.now()}.${blob.type.includes("wav") ? "wav" : "mp3"}`;
    $(boxSel).hidden = false; $(audioSel).play().catch(() => {});
  }

  $("#ttsGo").addEventListener("click", async () => {
    const text = ttsText.value.trim();
    if (!text) { $("#ttsErr").textContent = "Type some text first"; return; }
    const blob = await generate({ text, language: $("#ttsLang").value, voice: $("#ttsVoice").value, provider: state.ttsProvider, speed: $("#ttsSpeed").value, btn: $("#ttsGo"), errEl: $("#ttsErr") });
    if (blob) play(blob, "#ttsAudio", "#ttsDownload", "#ttsOut");
  });

  // ---------- Speech to text ----------
  let sttBlob = null, recorder = null, chunks = [];
  const setSttFile = (blob, name) => { sttBlob = blob; $("#sttFileName").textContent = name; $("#sttGo").disabled = !blob; };
  $("#sttFile").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) setSttFile(f, f.name); });
  $$("#sttProvider button").forEach((b) => b.addEventListener("click", () => { state.sttProvider = b.dataset.p; setSeg("#sttProvider", b.dataset.p); }));
  const drop = $("#sttDrop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) setSttFile(f, f.name); });

  $("#recBtn").addEventListener("click", async () => {
    if (recorder?.state === "recording") { recorder.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream); chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        $("#recBtn").classList.remove("live"); $("#recLabel").textContent = "Tap to record again";
        const type = recorder.mimeType || "audio/webm";
        setSttFile(new Blob(chunks, { type }), "Your recording");
      };
      recorder.start();
      $("#recBtn").classList.add("live"); $("#recLabel").textContent = "Recording… tap to stop";
    } catch { $("#sttErr").textContent = "Microphone not available. Allow mic access or upload a file."; }
  });

  $("#sttGo").addEventListener("click", async () => {
    if (!sttBlob) return;
    $("#sttErr").textContent = "";
    const btn = $("#sttGo"); btn.disabled = true; btn.textContent = "Transcribing…";
    try {
      const form = new FormData();
      const ext = (sttBlob.type.split("/")[1] || "webm").split(";")[0];
      form.append("audio", sttBlob, sttBlob.name || `recording.${ext}`);
      form.append("provider", state.sttProvider);
      form.append("language", $("#sttLang").value);
      const data = await (await api("/api/stt", { body: form })).json();
      $("#sttText").value = data.text || "(No speech found)";
      $("#sttOut").hidden = false;
    } catch (e) { $("#sttErr").textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "Transcribe"; }
  });
  $("#sttCopy").addEventListener("click", () => navigator.clipboard.writeText($("#sttText").value));
  $("#sttToTts").addEventListener("click", () => {
    ttsText.value = $("#sttText").value; ttsText.dispatchEvent(new Event("input"));
    if ($("#sttLang").value) { $("#ttsLang").value = $("#sttLang").value; renderSamples(); }
    showTab("tts");
  });

  // ---------- Voice cloning ----------
  $("#cloneForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#cloneErr").textContent = ""; $("#cloneOk").textContent = "";
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Creating voice…";
    try {
      const data = await (await api("/api/clone", { body: new FormData(e.target) })).json();
      $("#cloneOk").textContent = `“${data.name}” is ready. Pick it under ElevenLabs → My cloned voices in Text to Speech.`;
      delete state.voices.elevenlabs;
      e.target.reset();
      if (state.ttsProvider === "elevenlabs") loadVoices("elevenlabs");
    } catch (err) { $("#cloneErr").textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = "Create voice"; }
  });

  // ---------- Translate & speak ----------
  $("#dubGo").addEventListener("click", async () => {
    $("#dubErr").textContent = "";
    const text = $("#dubIn").value.trim();
    if (!text) { $("#dubErr").textContent = "Type some text first"; return; }
    const btn = $("#dubGo"); btn.disabled = true; btn.textContent = "Translating…";
    try {
      const data = await (await api("/api/translate", { json: { text, target: $("#dubLang").value } })).json();
      $("#dubOut").value = data.text;
    } catch (e) { $("#dubErr").textContent = e.message; }
    finally { btn.disabled = false; btn.textContent = "Translate"; }
  });
  $("#dubSpeak").addEventListener("click", async () => {
    const text = $("#dubOut").value.trim();
    if (!text) { $("#dubErr").textContent = "Translate first (or type in the right box)"; return; }
    const blob = await generate({ text, language: $("#dubLang").value, voice: $("#dubVoice").value, provider: "sarvam", speed: 1, btn: $("#dubSpeak"), errEl: $("#dubErr") });
    if (blob) play(blob, "#dubAudio", "#dubDownload", "#dubOutAudio");
  });

  // ---------- History (IndexedDB, this browser only) ----------
  const DB = new Promise((ok, bad) => {
    const r = indexedDB.open("voice-studio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("items", { keyPath: "id", autoIncrement: true });
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  });
  const store = async (mode) => (await DB).transaction("items", mode).objectStore("items");
  const all = async () => new Promise(async (ok) => { const r = (await store("readonly")).getAll(); r.onsuccess = () => ok(r.result.reverse()); r.onerror = () => ok([]); });
  async function saveHistory(item) {
    try {
      (await store("readwrite")).add({ ...item, at: Date.now() });
      const items = await all();
      const s = await store("readwrite");
      items.slice(30).forEach((i) => s.delete(i.id));
    } catch { /* private mode: history off */ }
  }
  async function renderHistory() {
    const items = await all().catch(() => []);
    const list = $("#histList");
    list.innerHTML = items.length ? "" : `<li class="empty card">Nothing yet. Generate some speech and it will appear here.</li>`;
    for (const i of items) {
      const li = document.createElement("li"); li.className = "card";
      const url = URL.createObjectURL(i.blob);
      li.innerHTML = `<div><div class="t">${esc(i.text)}</div><div class="m">${esc(i.provider)} · ${esc(i.voice || "default")} · ${esc(i.language)} · ${new Date(i.at).toLocaleString()}</div></div>
        <audio controls src="${url}"></audio><a class="ghost" href="${url}" download="voice-${i.id}.${i.blob.type.includes("wav") ? "wav" : "mp3"}">Download</a>`;
      list.append(li);
    }
  }
  $("#histClear").addEventListener("click", async () => { (await store("readwrite")).clear(); renderHistory(); });

  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

  init();
})();
