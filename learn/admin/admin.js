// Dev Inventor admin control panel (single page app, hash routes).
(() => {
  const app = document.getElementById("app");
  const API = "api/admin"; // relative: works at /admin/ and on a separate admin port
  let admin = null;
  let studentUrl = "/";

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`;
  }
  function fmtDate(v, withTime) {
    if (!v) return "—";
    const raw = String(v);
    const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? raw : raw.replace(" ", "T") + "Z");
    if (isNaN(d)) return v;
    return withTime ? d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }
  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  // Thumbnails: a full URL (Supabase storage) or a file name served by the Node server.
  const thumbUrl = (t) => /^https?:\/\//.test(t) ? t : "/media/thumb/" + encodeURIComponent(t);
  const bar = (p) => `<div class="bar${p >= 100 ? " ok" : ""}"><i style="width:${Math.min(100, p)}%"></i></div>`;
  const KIND = { video: "🎬 Uploaded video", youtube: "▶️ YouTube / Google Drive", text: "📄 Text / code" };

  async function api(path, opts = {}) {
    if (window.DI_BACKEND) {
      try { return await window.DI_BACKEND.admin(opts.method || "GET", path, opts.json); }
      catch (e) { if (e.status === 401 && path !== "/login") { admin = null; render(); } throw e; }
    }
    const init = { method: opts.method || "GET", credentials: "same-origin", headers: {} };
    if (opts.json !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opts.json); }
    const res = await fetch(`${API}${path}`, init);
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (res.status === 401 && path !== "/login") { admin = null; render(); throw new Error("Session expired. Please log in again."); }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  // Multipart upload with a progress callback (for big videos).
  function upload(method, path, formData, onProgress) {
    if (window.DI_BACKEND) return window.DI_BACKEND.admin(method, path, formData, onProgress);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, `${API}${path}`);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText); } catch { /* not json */ }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || `Upload failed (${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection."));
      xhr.send(formData);
    });
  }

  let toastTimer;
  function toast(text) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = text; t.classList.remove("hidden");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 2800);
  }
  const showError = (box, e) => { box.innerHTML = `<div class="msg error">${esc(e.message || e)}</div>`; };

  // ---------- login ----------
  function loginView() {
    app.innerHTML = `
      <div class="login-wrap">
        <form class="card auth-card" id="loginForm">
          <a class="logo" href="${esc(studentUrl)}">Dev<span>Inventor</span></a>
          <h1 style="margin-top:14px">Admin login 🛠</h1>
          <p class="muted">Control panel for courses, videos and students.</p>
          <label for="email">Admin email</label><input id="email" name="email" type="email" autocomplete="username" required>
          <label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required>
          <button class="btn" type="submit">Log in</button>
          <div id="msg"></div>
          <p class="switch"><a href="${esc(studentUrl)}">← Back to the student website</a></p>
        </form>
      </div>`;
    const form = document.getElementById("loginForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector("button"); btn.disabled = true;
      try {
        const r = await api("/login", { method: "POST", json: Object.fromEntries(new FormData(form)) });
        admin = r.admin;
        if (!location.hash || location.hash === "#/login") location.hash = "#/";
        render();
      } catch (err) { showError(document.getElementById("msg"), err); btn.disabled = false; }
    };
  }

  // ---------- layout ----------
  function shell(active, inner) {
    const item = (href, key, label) => `<a class="item ${active === key ? "active" : ""}" href="${href}">${label}</a>`;
    app.innerHTML = `
      <div class="shell">
        <nav class="sidebar">
          <a class="logo" href="#/">Dev<span>Inventor</span></a>
          <div class="tagline">Admin control panel</div>
          ${item("#/", "home", "📊 Overview")}
          ${item("#/courses", "courses", "📚 Courses & videos")}
          ${item("#/students", "students", "👩‍🎓 Students")}
          ${item("#/settings", "settings", "⚙️ Settings")}
          <div class="bottom">
            <a class="btn btn-ghost btn-sm" href="${esc(studentUrl)}" target="_blank" rel="noopener">🌐 Open student website</a>
            <button class="btn btn-ghost btn-sm" id="logoutBtn">Log out</button>
          </div>
        </nav>
        <main class="content" id="content">${inner || '<div class="spinner"></div>'}</main>
      </div>`;
    document.getElementById("logoutBtn").onclick = async () => {
      await api("/logout", { method: "POST" }).catch(() => {});
      admin = null; location.hash = "#/login"; render();
    };
    return document.getElementById("content");
  }

  // ---------- overview ----------
  async function homeView() {
    const c = shell("home");
    const { stats: s, recent_students } = await api("/stats");
    c.innerHTML = `
      <div class="page-head"><h1>Welcome, ${esc(admin.name)} 👋</h1><a class="btn" href="#/courses/new">＋ New course</a></div>
      <div class="grid grid-stats">
        <div class="stat"><div class="v">${s.students}</div><div class="k">👩‍🎓 Students signed up</div></div>
        <div class="stat"><div class="v">${s.active_week}</div><div class="k">🔥 Active in last 7 days</div></div>
        <div class="stat"><div class="v">${s.published_courses} / ${s.courses}</div><div class="k">📚 Published courses</div></div>
        <div class="stat"><div class="v">${s.lessons}</div><div class="k">🎬 Lessons</div></div>
        <div class="stat"><div class="v">${s.enrollments}</div><div class="k">📝 Enrollments</div></div>
        <div class="stat"><div class="v">${s.lessons_completed}</div><div class="k">✅ Lessons completed</div></div>
        <div class="stat"><div class="v">${fmtTime(s.total_time)}</div><div class="k">⏱ Total learning time</div></div>
      </div>
      <h2 style="margin:28px 0 12px">Newest students</h2>
      ${studentsTable(recent_students)}
      <p style="margin-top:12px"><a href="#/students">See all students →</a></p>`;
  }

  function studentsTable(users) {
    if (!users.length) return `<div class="empty">No students yet. Share your website link so people can sign up.</div>`;
    return `<div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Last login</th><th>Courses</th><th>Lessons done</th><th style="min-width:130px">Progress</th><th>Time spent</th></tr></thead>
      <tbody>${users.map((u) => `
        <tr style="cursor:pointer" onclick="location.hash='#/students/${u.id}'">
          <td><b>${esc(u.name)}</b>${u.role === "admin" ? ' <span class="pill brand">admin</span>' : ""}</td>
          <td class="muted">${esc(u.email)}</td>
          <td>${fmtDate(u.created_at)}</td>
          <td>${fmtDate(u.last_login, true)}</td>
          <td>${u.courses_enrolled}</td>
          <td>${u.lessons_completed}</td>
          <td>${u.progress !== undefined ? `${bar(u.progress)}<span class="small muted">${u.progress}%</span>` : ""}</td>
          <td>${fmtTime(u.total_time)}</td>
        </tr>`).join("")}</tbody></table></div>`;
  }

  // ---------- courses ----------
  async function coursesView() {
    const c = shell("courses");
    const { courses } = await api("/courses");
    c.innerHTML = `
      <div class="page-head"><h1>Courses & videos</h1><a class="btn" href="#/courses/new">＋ New course</a></div>
      ${courses.length ? `<div class="table-wrap"><table>
        <thead><tr><th></th><th>Course</th><th>Category</th><th>Lessons</th><th>Students</th><th>Status</th><th>Updated</th><th></th></tr></thead>
        <tbody>${courses.map((x) => `
          <tr>
            <td>${x.thumbnail ? `<img class="thumb-sm" src="${esc(thumbUrl(x.thumbnail))}" alt="">` : `<div class="thumb-sm">💡</div>`}</td>
            <td><a href="#/courses/${x.id}"><b>${esc(x.title)}</b></a><div class="small muted">${esc(x.level)}</div></td>
            <td>${esc(x.category) || "—"}</td>
            <td>${x.lesson_count}</td>
            <td>${x.enrolled_count}</td>
            <td>${x.published ? '<span class="pill ok">Published</span>' : '<span class="pill">Draft</span>'}</td>
            <td>${fmtDate(x.updated_at)}</td>
            <td><a class="btn btn-ghost btn-sm" href="#/courses/${x.id}">Edit</a></td>
          </tr>`).join("")}</tbody></table></div>`
      : `<div class="empty">No courses yet.<br><a class="btn" style="margin-top:14px" href="#/courses/new">Create your first course</a></div>`}`;
  }

  function courseForm(course) {
    const x = course || { title: "", description: "", category: "", level: "Beginner", published: 0 };
    return `
      <form id="courseForm" class="card">
        <h2>${course ? "Course details" : "New course"}</h2>
        <label>Title *</label><input name="title" required maxlength="200" value="${esc(x.title)}" placeholder="e.g. ESP32 IoT from zero">
        <label>Description</label><textarea name="description" rows="5" placeholder="What will students learn?">${esc(x.description)}</textarea>
        <div class="row">
          <div><label>Category</label><input name="category" maxlength="80" value="${esc(x.category)}" placeholder="e.g. IoT, Arduino, Python"></div>
          <div><label>Level</label><select name="level">${["Beginner", "Intermediate", "Advanced"].map((l) => `<option ${x.level === l ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        </div>
        <label>Thumbnail image <span class="muted small">(JPG/PNG/WebP, 16:9 looks best)</span></label>
        ${x.thumbnail ? `<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px"><img class="thumb-sm" style="width:120px;height:68px" src="${esc(thumbUrl(x.thumbnail))}" alt="">
          <label class="check" style="margin:0"><input type="checkbox" name="remove_thumbnail" value="1"> Remove</label></div>` : ""}
        <input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp,image/gif">
        <label class="check"><input type="checkbox" name="published" value="1" ${x.published ? "checked" : ""}> Published (visible to students)</label>
        <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
          <button class="btn" type="submit">${course ? "Save changes" : "Create course"}</button>
          ${course ? `<a class="btn btn-ghost" href="${esc(studentUrl.replace(/\/?$/, "/"))}course.html?id=${course.id}" target="_blank" rel="noopener">👁 View as student</a>` : ""}
        </div>
        <div id="courseMsg"></div>
      </form>`;
  }

  function bindCourseForm(course) {
    const form = document.getElementById("courseForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
      const fd = new FormData(form);
      if (!fd.get("published")) fd.set("published", "0");
      try {
        const r = await upload(course ? "PUT" : "POST", course ? `/courses/${course.id}` : "/courses", fd);
        toast(course ? "Course saved" : "Course created — now add lessons");
        if (!course) location.hash = `#/courses/${r.course.id}`; else render();
      } catch (err) { showError(document.getElementById("courseMsg"), err); btn.disabled = false; }
    };
  }

  async function newCourseView() {
    const c = shell("courses");
    c.innerHTML = `<div class="page-head"><h1><a href="#/courses">Courses</a> / New</h1></div>${courseForm(null)}`;
    bindCourseForm(null);
  }

  async function courseView(id) {
    const c = shell("courses");
    const { course, lessons, students } = await api(`/courses/${id}`);
    c.innerHTML = `
      <div class="page-head">
        <h1><a href="#/courses">Courses</a> / ${esc(course.title)}</h1>
        ${course.published ? '<span class="pill ok">Published</span>' : '<span class="pill">Draft – students can\'t see it yet</span>'}
      </div>
      <div class="two-col">
        <div>
          <section class="card" style="margin-bottom:20px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <h2>Lessons (${lessons.length})</h2>
              <button class="btn btn-sm" id="addLessonBtn">＋ Add lesson / video</button>
            </div>
            <div id="lessonFormBox"></div>
            <div class="grid" style="gap:8px;margin-top:14px" id="lessonList">
              ${lessons.map((l, i) => `
                <div class="lesson-row" data-id="${l.id}">
                  <span class="muted small" style="width:22px">${i + 1}</span>
                  <div class="t"><b>${esc(l.title)}</b>
                    <span class="small muted">${KIND[l.kind]}${l.duration_sec ? " · " + fmtTime(l.duration_sec) : ""}${l.code ? " · 💻 code" : ""}${l.files.length ? ` · 📦 ${l.files.length} file(s)` : ""}</span></div>
                  <div class="acts">
                    <button class="btn btn-ghost btn-sm" data-act="up" ${i === 0 ? "disabled" : ""} title="Move up">↑</button>
                    <button class="btn btn-ghost btn-sm" data-act="down" ${i === lessons.length - 1 ? "disabled" : ""} title="Move down">↓</button>
                    <button class="btn btn-ghost btn-sm" data-act="edit">Edit</button>
                    <button class="btn btn-danger btn-sm" data-act="del">Delete</button>
                  </div>
                </div>`).join("") || `<div class="empty">No lessons yet. Click “Add lesson / video”.</div>`}
            </div>
          </section>
          ${courseForm(course)}
          <section class="card danger-zone" style="margin-top:20px">
            <h2>Delete course</h2>
            <p class="muted small">Deletes the course, all its lessons, videos, files and student progress. This cannot be undone.</p>
            <button class="btn btn-danger" style="margin-top:12px" id="delCourse">Delete this course</button>
          </section>
        </div>
        <aside>
          <section class="card">
            <h2>Students in this course (${students.length})</h2>
            ${students.length ? `<div class="grid" style="gap:12px;margin-top:12px">${students.map((s) => `
              <a href="#/students/${s.id}" style="color:var(--text)">
                <div style="display:flex;justify-content:space-between" class="small"><b>${esc(s.name)}</b><span class="muted">${s.progress}% · ${fmtTime(s.time_spent)}</span></div>
                ${bar(s.progress)}
              </a>`).join("")}</div>` : `<p class="muted small" style="margin-top:8px">Nobody has enrolled yet.</p>`}
          </section>
        </aside>
      </div>`;
    bindCourseForm(course);

    document.getElementById("addLessonBtn").onclick = () => openLessonForm(course, null);
    document.getElementById("delCourse").onclick = async () => {
      if (!confirm(`Delete "${course.title}" and everything in it? This cannot be undone.`)) return;
      try { await api(`/courses/${course.id}`, { method: "DELETE" }); toast("Course deleted"); location.hash = "#/courses"; }
      catch (e) { toast(e.message); }
    };
    document.getElementById("lessonList").onclick = async (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const id = Number(btn.closest(".lesson-row").dataset.id);
      const lesson = lessons.find((l) => l.id === id);
      const act = btn.dataset.act;
      try {
        if (act === "edit") return openLessonForm(course, lesson);
        if (act === "del") {
          if (!confirm(`Delete lesson "${lesson.title}"?`)) return;
          await api(`/lessons/${id}`, { method: "DELETE" }); toast("Lesson deleted"); return render();
        }
        const order = lessons.map((l) => l.id);
        const i = order.indexOf(id), j = act === "up" ? i - 1 : i + 1;
        [order[i], order[j]] = [order[j], order[i]];
        await api(`/courses/${course.id}/reorder`, { method: "POST", json: { order } });
        render();
      } catch (err) { toast(err.message); }
    };
  }

  function openLessonForm(course, lesson) {
    const box = document.getElementById("lessonFormBox");
    const l = lesson || { title: "", kind: "video", video_url: "", content: "", code: "", code_lang: "", duration_sec: 0, files: [] };
    box.innerHTML = `
      <form id="lessonForm" style="margin-top:16px;padding:18px;border:1px solid var(--brand);border-radius:12px;background:var(--bg2)">
        <h3>${lesson ? "Edit lesson" : "New lesson"}</h3>
        <label>Lesson title *</label><input name="title" required maxlength="200" value="${esc(l.title)}">
        <label>Lesson type</label>
        <div class="tabs-kind">
          ${Object.entries(KIND).map(([k, v]) => `<label><input type="radio" name="kind" value="${k}" ${l.kind === k ? "checked" : ""}> ${v}</label>`).join("")}
        </div>
        <div data-for="video">
          <label>Video file ${lesson && l.video_file ? '<span class="muted small">(leave empty to keep the current video)</span>' : "*"}</label>
          <input type="file" name="video" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-matroska,video/ogg,.mkv,.mov,.m4v">
          <p class="small muted">MP4 (H.264) plays on every phone and browser.</p>
        </div>
        <div data-for="youtube"><label>YouTube or Google Drive video link *</label><input name="video_url" value="${esc(l.video_url)}" placeholder="https://www.youtube.com/watch?v=…  or  https://drive.google.com/file/d/…/view">
          <p class="small muted">YouTube: upload as <b>Unlisted</b>. Google Drive: Share → General access → <b>Anyone with the link</b>, then Copy link.</p></div>
        <div class="row">
          <div><label>Duration (minutes)</label><input name="duration_min" type="number" min="0" step="any" value="${l.duration_sec ? +(l.duration_sec / 60).toFixed(1) : ""}" placeholder="auto for uploaded videos"></div>
          <div><label>Code language</label><input name="code_lang" value="${esc(l.code_lang)}" placeholder="e.g. C++, Python, Arduino"></div>
        </div>
        <label>Notes / explanation</label><textarea name="content" rows="5" placeholder="Steps, circuit connections, links…">${esc(l.content)}</textarea>
        <label>Source code <span class="muted small">(shown with a Copy button)</span></label><textarea class="code" name="code" spellcheck="false">${esc(l.code)}</textarea>
        <label>Downloadable files <span class="muted small">(source code .zip, .ino, .py, PDF, circuit diagrams… you can pick many)</span></label>
        <input type="file" name="files" multiple>
        ${l.files.length ? `<ul class="files">${l.files.map((f) => `<li class="lesson-row" style="padding:8px 12px"><span class="t">📦 ${esc(f.original_name)} <span class="muted small">${fmtSize(f.size)}</span></span>
          <button type="button" class="btn btn-danger btn-sm" data-delfile="${f.id}">Remove</button></li>`).join("")}</ul>` : ""}
        <div class="upload-progress hidden" id="upProg">${bar(0)}<span class="small muted" id="upText">Uploading…</span></div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn" type="submit">${lesson ? "Save lesson" : "Add lesson"}</button>
          <button class="btn btn-ghost" type="button" id="cancelLesson">Cancel</button>
        </div>
        <div id="lessonMsg"></div>
      </form>`;
    const form = document.getElementById("lessonForm");
    const showKind = () => {
      const k = form.querySelector("input[name=kind]:checked").value;
      form.querySelectorAll("[data-for]").forEach((el) => el.classList.toggle("hidden", el.dataset.for !== k));
    };
    form.querySelectorAll("input[name=kind]").forEach((r) => (r.onchange = showKind));
    showKind();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("cancelLesson").onclick = () => { box.innerHTML = ""; };

    // Read the video length automatically.
    form.querySelector("input[name=video]").onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => {
        if (isFinite(v.duration)) form.duration_min.value = +(v.duration / 60).toFixed(1);
        URL.revokeObjectURL(v.src);
      };
      v.src = URL.createObjectURL(file);
    };

    form.querySelectorAll("[data-delfile]").forEach((b) => (b.onclick = async () => {
      if (!confirm("Remove this file?")) return;
      try { await api(`/files/${b.dataset.delfile}`, { method: "DELETE" }); b.closest("li").remove(); toast("File removed"); }
      catch (err) { toast(err.message); }
    }));

    form.onsubmit = async (e) => {
      e.preventDefault();
      const msg = document.getElementById("lessonMsg"); msg.innerHTML = "";
      const fd = new FormData(form);
      fd.set("duration_sec", String(Math.round((Number(fd.get("duration_min")) || 0) * 60)));
      fd.delete("duration_min");
      const kind = fd.get("kind");
      const vid = fd.get("video");
      if (kind !== "video" || !vid || !vid.size) fd.delete("video");
      const files = fd.getAll("files").filter((f) => f && f.size);
      fd.delete("files");
      files.forEach((f) => fd.append("files", f));
      if (kind === "video" && !fd.get("video") && !(lesson && lesson.video_file)) return showError(msg, "Please choose a video file.");
      const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
      const prog = document.getElementById("upProg"); prog.classList.remove("hidden");
      try {
        await upload(lesson ? "PUT" : "POST", lesson ? `/lessons/${lesson.id}` : `/courses/${course.id}/lessons`, fd, (p) => {
          prog.querySelector(".bar i").style.width = Math.round(p * 100) + "%";
          document.getElementById("upText").textContent = p < 1 ? `Uploading… ${Math.round(p * 100)}%` : "Processing…";
        });
        toast(lesson ? "Lesson saved" : "Lesson added");
        render();
      } catch (err) { showError(msg, err); btn.disabled = false; prog.classList.add("hidden"); }
    };
  }

  // ---------- students ----------
  async function studentsView() {
    const c = shell("students");
    const { users } = await api("/users");
    const students = users.filter((u) => u.role !== "admin");
    c.innerHTML = `
      <div class="page-head"><h1>Students (${students.length})</h1><input id="q" type="search" placeholder="Search name or email…" style="width:260px"></div>
      <div id="tbl">${studentsTable(students)}</div>`;
    document.getElementById("q").oninput = (e) => {
      const t = e.target.value.trim().toLowerCase();
      document.getElementById("tbl").innerHTML = studentsTable(students.filter((u) => (u.name + " " + u.email).toLowerCase().includes(t)));
    };
  }

  async function studentView(id) {
    const c = shell("students");
    const d = await api(`/users/${id}`);
    const u = d.user;
    const byCourse = {};
    for (const l of d.lessons) (byCourse[l.course_id] ||= []).push(l);
    c.innerHTML = `
      <div class="page-head"><h1><a href="#/students">Students</a> / ${esc(u.name)}</h1></div>
      <div class="grid grid-stats" style="margin-bottom:22px">
        <div class="stat"><div class="v" style="font-size:1.1rem">${esc(u.email)}</div><div class="k">Email</div></div>
        <div class="stat"><div class="v">${fmtTime(d.total_time)}</div><div class="k">⏱ Total time spent</div></div>
        <div class="stat"><div class="v">${d.courses.length}</div><div class="k">📚 Courses enrolled</div></div>
        <div class="stat"><div class="v">${d.lessons.filter((l) => l.completed).length}</div><div class="k">✅ Lessons completed</div></div>
        <div class="stat"><div class="v" style="font-size:1.05rem">${fmtDate(u.created_at)}</div><div class="k">Joined</div></div>
        <div class="stat"><div class="v" style="font-size:1.05rem">${fmtDate(u.last_login, true)}</div><div class="k">Last login</div></div>
      </div>
      <div class="two-col">
        <section>
          <h2 style="margin-bottom:12px">Course progress</h2>
          ${d.courses.length ? d.courses.map((co) => `
            <div class="card" style="margin-bottom:12px">
              <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b><a href="#/courses/${co.id}">${esc(co.title)}</a></b>
                <span class="small muted">${co.completed_count}/${co.lesson_count} lessons · ${fmtTime(co.time_spent)} · last active ${fmtDate(co.last_active, true)}</span></div>
              <div style="margin:8px 0">${bar(co.progress)}</div><span class="small muted">${co.progress}% complete · enrolled ${fmtDate(co.enrolled_at)}</span>
              ${(byCourse[co.id] || []).length ? `<table style="margin-top:10px"><thead><tr><th>Lesson</th><th>Status</th><th>Time</th></tr></thead><tbody>
                ${byCourse[co.id].map((l) => `<tr><td>${esc(l.title)}</td><td>${l.completed ? `<span class="pill ok">✓ ${fmtDate(l.completed_at)}</span>` : '<span class="pill">In progress</span>'}</td><td>${fmtTime(l.time_spent)}</td></tr>`).join("")}
              </tbody></table>` : ""}
            </div>`).join("") : `<div class="empty">This student hasn't started a course yet.</div>`}
        </section>
        <aside>
          <section class="card">
            <h2>Daily activity</h2>
            ${d.activity.length ? `<table style="margin-top:8px"><tbody>${d.activity.map((a) => `<tr><td>${esc(a.day)}</td><td style="text-align:right">${fmtTime(a.seconds)}</td></tr>`).join("")}</tbody></table>`
              : `<p class="muted small">No activity yet.</p>`}
          </section>
          ${u.role !== "admin" ? `<section class="card danger-zone" style="margin-top:16px">
            <h2>Delete student</h2><p class="muted small">Removes the account and all progress.</p>
            <button class="btn btn-danger btn-sm" style="margin-top:10px" id="delUser">Delete account</button></section>` : ""}
        </aside>
      </div>`;
    const del = document.getElementById("delUser");
    if (del) del.onclick = async () => {
      if (!confirm(`Delete ${u.name}'s account and progress?`)) return;
      try { await api(`/users/${u.id}`, { method: "DELETE" }); toast("Student deleted"); location.hash = "#/students"; }
      catch (e) { toast(e.message); }
    };
  }

  // ---------- settings ----------
  function settingsView() {
    const c = shell("settings");
    c.innerHTML = `
      <div class="page-head"><h1>Settings</h1></div>
      <form class="card" id="pwForm" style="max-width:480px">
        <h2>Change admin password</h2>
        <p class="muted small">Logged in as ${esc(admin.email)}</p>
        <label>Current password</label><input type="password" name="current" autocomplete="current-password" required>
        <label>New password <span class="muted small">(at least 8 characters)</span></label><input type="password" name="next" autocomplete="new-password" minlength="8" required>
        <button class="btn" style="margin-top:16px">Change password</button>
        <div id="pwMsg"></div>
      </form>`;
    const form = document.getElementById("pwForm");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const msg = document.getElementById("pwMsg");
      try {
        await api("/password", { method: "POST", json: Object.fromEntries(new FormData(form)) });
        msg.innerHTML = `<div class="msg ok">Password changed.</div>`; form.reset();
      } catch (err) { showError(msg, err); }
    };
  }

  // ---------- router ----------
  async function render() {
    if (!admin) return loginView();
    const parts = (location.hash.replace(/^#\/?/, "") || "").split("/");
    try {
      if (parts[0] === "courses" && parts[1] === "new") await newCourseView();
      else if (parts[0] === "courses" && parts[1]) await courseView(Number(parts[1]));
      else if (parts[0] === "courses") await coursesView();
      else if (parts[0] === "students" && parts[1]) await studentView(decodeURIComponent(parts[1]));
      else if (parts[0] === "students") await studentsView();
      else if (parts[0] === "settings") settingsView();
      else await homeView();
    } catch (e) {
      if (!admin) return;
      const c = document.getElementById("content") || shell("");
      c.innerHTML = `<div class="empty">${esc(e.message)}<br><a href="#/">Back to overview</a></div>`;
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);

  api("/me").then((r) => { admin = r.admin; studentUrl = r.studentUrl || "/"; render(); })
    .catch(() => render());
})();
