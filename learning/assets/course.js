(async () => {
  const user = await DI.layout("courses");
  const el = document.getElementById("coursePage");
  const id = Number(DI.param("id"));
  let d;
  try { d = await DI.api("/courses/" + id); }
  catch (e) { el.innerHTML = `<div class="empty" style="margin:40px 0">${DI.esc(e.message)}<br><a href="index.html">Back to courses</a></div>`; return; }
  const c = d.course;
  document.title = `${c.title} – Dev Inventor`;
  const total = d.lessons.reduce((s, l) => s + (l.duration_sec || 0), 0);
  const startId = d.next_lesson_id || (d.lessons[0] && d.lessons[0].id);

  let action;
  if (!d.lessons.length) action = `<p class="muted">Lessons are coming soon.</p>`;
  else if (!user) action = `<a class="btn" href="signup.html?next=${encodeURIComponent("course.html?id=" + c.id)}">Sign up to start learning</a>
                            <p class="small muted" style="margin-top:8px">Already have an account? <a href="login.html?next=${encodeURIComponent("course.html?id=" + c.id)}">Log in</a></p>`;
  else if (d.progress >= 100) action = `<span class="pill ok">🎉 You completed this course</span> <a class="btn btn-ghost btn-sm" href="lesson.html?id=${d.lessons[0].id}">Watch again</a>`;
  else action = `<a class="btn" href="lesson.html?id=${startId}">${d.completed_count ? "▶ Continue learning" : "▶ Start course"}</a>`;

  el.innerHTML = `
    <div class="course-hero">
      <div>
        <a href="index.html#courses" class="small">← All courses</a>
        <div class="meta" style="margin-top:12px">${c.category ? `<span class="pill brand">${DI.esc(c.category)}</span>` : ""}<span class="pill">${DI.esc(c.level)}</span></div>
        <h1>${DI.esc(c.title)}</h1>
        <div class="meta" style="margin-bottom:16px"><span>📚 ${d.lessons.length} lessons</span>${total ? `<span>⏱ ${DI.fmtDuration(total)}</span>` : ""}</div>
        ${user && d.lessons.length ? `
          <div class="card" style="padding:16px;margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px" class="small">
              <b>Your progress: ${d.progress}%</b><span class="muted">${d.completed_count}/${d.lessons.length} lessons · ${DI.fmtTime(d.time_spent)} spent</span>
            </div>
            ${DI.bar(d.progress)}
          </div>` : ""}
        ${action}
      </div>
      ${DI.thumb(c)}
    </div>
    ${c.description ? `<section class="block card"><h2>About this course</h2><p class="prewrap muted">${DI.esc(c.description)}</p></section>` : ""}
    <section class="block" style="margin-bottom:56px">
      <h2 style="margin-bottom:12px">Lessons</h2>
      <ol class="lesson-list">
        ${d.lessons.map((l, i) => `
          <li><a href="${user ? `lesson.html?id=${l.id}` : `login.html?next=${encodeURIComponent("lesson.html?id=" + l.id)}`}" class="${l.completed ? "done" : ""}">
            <span class="num">${l.completed ? "✓" : i + 1}</span>
            <span class="t">${DI.KIND_ICON[l.kind] || ""} ${DI.esc(l.title)}</span>
            ${l.has_code ? `<span class="pill">💻 code</span>` : ""}
            ${l.duration_sec ? `<span class="small muted">${DI.fmtDuration(l.duration_sec)}</span>` : ""}
            ${!user ? `<span class="small muted">🔒</span>` : ""}
          </a></li>`).join("") || `<li class="empty">No lessons yet.</li>`}
      </ol>
    </section>`;
})();
