(async () => {
  const user = await DI.layout("courses");
  if (!DI.requireLogin(user)) return;
  const el = document.getElementById("lessonPage");
  const id = Number(DI.param("id"));
  let d;
  try { d = await DI.api("/lessons/" + id); }
  catch (e) { el.innerHTML = `<div class="empty" style="margin:40px 0">${DI.esc(e.message)}<br><a href="index.html">Back to courses</a></div>`; return; }
  const L = d.lesson;
  document.title = `${L.title} – Dev Inventor`;

  const ytId = (url) => (String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/) || [])[1];
  const driveId = (url) => (String(url || "").match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/) || [])[1];
  const linkify = (text) => DI.esc(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";

  let player = "";
  if (L.kind === "video" && L.video_src) {
    player = `<div class="player"><video id="video" controls playsinline preload="metadata" controlslist="nodownload" src="${DI.esc(L.video_src)}"></video></div>`;
  } else if (L.kind === "youtube" && ytId(L.video_url)) {
    player = `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${ytId(L.video_url)}?rel=0" title="${DI.esc(L.title)}"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  } else if (L.kind === "youtube" && driveId(L.video_url)) {
    player = `<div class="player"><iframe src="https://drive.google.com/file/d/${driveId(L.video_url)}/preview" title="${DI.esc(L.title)}"
      allow="autoplay; encrypted-media" allowfullscreen></iframe></div>`;
  }

  el.innerHTML = `
    <div class="lesson-layout">
      <div>
        <a href="course.html?id=${d.course.id}" class="small">← ${DI.esc(d.course.title)}</a>
        ${player ? `<div style="margin-top:12px">${player}</div>` : ""}
        <h1 class="lesson-title">${DI.KIND_ICON[L.kind] || ""} ${DI.esc(L.title)}</h1>
        <div class="lesson-bar">
          <span class="muted small" id="timeInfo">⏱ You've spent ${DI.fmtTime(d.progress.time_spent)} on this lesson</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${d.prev_id ? `<a class="btn btn-ghost btn-sm" href="lesson.html?id=${d.prev_id}">← Previous</a>` : ""}
            <button class="btn btn-sm ${d.progress.completed ? "btn-ghost" : "btn-ok"}" id="completeBtn"></button>
            ${d.next_id ? `<a class="btn btn-sm" href="lesson.html?id=${d.next_id}">Next →</a>` : ""}
          </div>
        </div>
        ${L.content ? `<section class="block card"><h2>📝 Notes</h2><div class="prewrap">${linkify(L.content)}</div></section>` : ""}
        ${L.code ? `<section class="block"><h2>💻 Source code ${L.code_lang ? `<span class="pill">${DI.esc(L.code_lang)}</span>` : ""}</h2>
          <div class="code-box"><button class="btn btn-ghost btn-sm copy" id="copyBtn">Copy</button><pre><code id="codeText">${DI.esc(L.code)}</code></pre></div></section>` : ""}
        ${L.files.length ? `<section class="block"><h2>📦 Downloads</h2><ul class="files">
          ${L.files.map((f) => `<li><a href="${DI.esc(f.url)}" download><span>⬇️ ${DI.esc(f.original_name)}</span><span class="muted small">${fmtSize(f.size)}</span></a></li>`).join("")}
          </ul></section>` : ""}
        ${!player && !L.content && !L.code && !L.files.length ? `<div class="empty">This lesson has no content yet.</div>` : ""}
      </div>
      <aside class="side card" style="padding:16px">
        <div class="small" style="display:flex;justify-content:space-between;margin-bottom:6px"><b>Course progress</b><span id="pctText">${d.course_progress}%</span></div>
        <div id="pctBar">${DI.bar(d.course_progress)}</div>
        <ol class="lesson-list" style="margin-top:14px">
          ${d.outline.map((o, i) => `
            <li><a href="lesson.html?id=${o.id}" data-oid="${o.id}" class="${o.completed ? "done" : ""} ${o.id === L.id ? "current" : ""}">
              <span class="num">${o.completed ? "✓" : i + 1}</span><span class="t small">${DI.esc(o.title)}</span></a></li>`).join("")}
        </ol>
      </aside>
    </div>`;

  // ---------- complete / not complete ----------
  let completed = d.progress.completed;
  const completeBtn = document.getElementById("completeBtn");
  const paintComplete = () => {
    completeBtn.textContent = completed ? "✓ Completed" : "Mark as complete";
    completeBtn.className = `btn btn-sm ${completed ? "btn-ghost" : "btn-ok"}`;
    const item = document.querySelector(`[data-oid="${L.id}"]`);
    if (item) {
      item.classList.toggle("done", completed);
      item.querySelector(".num").textContent = completed ? "✓" : d.outline.findIndex((o) => o.id === L.id) + 1;
    }
  };
  async function setComplete(value, silent) {
    if (value === completed) return;
    try {
      const r = await DI.api(`/lessons/${L.id}/complete`, { method: "POST", body: { completed: value } });
      completed = r.completed;
      paintComplete();
      document.getElementById("pctText").textContent = r.course_progress + "%";
      document.getElementById("pctBar").innerHTML = DI.bar(r.course_progress);
      if (!silent) DI.toast(completed ? (r.course_progress >= 100 ? "🎉 Course completed!" : "✅ Lesson completed") : "Marked as not complete");
    } catch (e) { DI.toast(e.message); }
  }
  completeBtn.onclick = () => setComplete(!completed);
  paintComplete();

  const copyBtn = document.getElementById("copyBtn");
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(L.code); DI.toast("Code copied"); }
    catch { DI.toast("Select the code and copy it manually"); }
  };

  // ---------- video: resume + auto-complete at 90% ----------
  const video = document.getElementById("video");
  if (video) {
    video.addEventListener("loadedmetadata", () => {
      const pos = d.progress.position_sec;
      if (pos > 5 && pos < video.duration - 5) video.currentTime = pos;
    }, { once: true });
    video.addEventListener("timeupdate", () => {
      if (!completed && video.duration && video.currentTime / video.duration >= 0.9) setComplete(true);
    });
    video.addEventListener("ended", () => setComplete(true));
  }

  // ---------- time spent: counted while this tab is visible and you are active ----------
  let pending = 0;
  let total = d.progress.time_spent;
  let lastActivity = Date.now();
  for (const ev of ["mousemove", "keydown", "scroll", "touchstart", "click"]) {
    addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true });
  }
  const watching = () => video && !video.paused && !video.ended;
  setInterval(() => {
    const active = Date.now() - lastActivity < 5 * 60 * 1000 || watching();
    if (document.visibilityState === "visible" && active) pending++;
  }, 1000);
  const timeInfo = document.getElementById("timeInfo");
  function flush(keepalive) {
    if (pending <= 0) return;
    const seconds = pending;
    pending = 0;
    const body = { seconds, position: video ? Math.floor(video.currentTime) : 0 };
    DI.api(`/lessons/${L.id}/heartbeat`, { method: "POST", body, keepalive })
      .then((r) => { total = r.time_spent; timeInfo.textContent = `⏱ You've spent ${DI.fmtTime(total)} on this lesson`; })
      .catch(() => { if (!keepalive) pending += seconds; });
  }
  setInterval(() => flush(false), 15000);
  addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
})();
