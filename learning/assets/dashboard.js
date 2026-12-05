(async () => {
  const user = await DI.layout("dashboard");
  if (!DI.requireLogin(user)) return;
  const el = document.getElementById("dash");
  let d;
  try { d = await DI.api("/dashboard"); }
  catch (e) { el.innerHTML = `<div class="empty" style="margin:40px 0">${DI.esc(e.message)}</div>`; return; }
  const s = d.stats;
  const initials = d.user.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const maxDay = Math.max(60, ...d.week.map((w) => w.seconds));
  const dayName = (day) => new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" });

  el.innerHTML = `
    <div class="welcome">
      <div style="display:flex;gap:16px;align-items:center">
        <div class="avatar">${DI.esc(initials)}</div>
        <div>
          <h1>Hi, ${DI.esc(d.user.name)} 👋</h1>
          <p class="muted small">${DI.esc(d.user.email)} · Member since ${DI.fmtDate(d.user.member_since)}</p>
        </div>
      </div>
      ${d.continue ? `<a class="btn" href="lesson.html?id=${d.continue.id}">▶ Continue: ${DI.esc(d.continue.title)}</a>` : `<a class="btn" href="index.html#courses">Browse courses</a>`}
    </div>

    <div class="grid grid-stats">
      <div class="stat"><div class="v">${DI.fmtTime(s.total_time)}</div><div class="k">⏱ Total time spent learning</div></div>
      <div class="stat"><div class="v">${DI.fmtTime(s.today_time)}</div><div class="k">📅 Today</div></div>
      <div class="stat"><div class="v">${DI.fmtTime(s.week_time)}</div><div class="k">🗓 Last 7 days</div></div>
      <div class="stat"><div class="v">${s.lessons_completed}</div><div class="k">✅ Lessons completed</div></div>
      <div class="stat"><div class="v">${s.courses_completed} / ${s.courses_enrolled}</div><div class="k">🎓 Courses completed</div></div>
    </div>

    <div class="two-col" style="margin:24px 0 56px">
      <section>
        <h2 style="margin-bottom:14px">My courses</h2>
        <div class="grid" style="gap:12px">
          ${d.courses.length ? d.courses.map((c) => `
            <div class="my-course">
              ${DI.thumb(c)}
              <div>
                <h3><a href="course.html?id=${c.id}" style="color:var(--text)">${DI.esc(c.title)}</a></h3>
                <div class="meta" style="margin:4px 0 8px">
                  <span>✅ ${c.completed_count}/${c.lesson_count} lessons</span>
                  <span>⏱ ${DI.fmtTime(c.time_spent)} spent</span>
                  ${c.last_active ? `<span>Last active ${DI.fmtDate(c.last_active)}</span>` : ""}
                </div>
                ${DI.bar(c.progress)}
                <span class="small muted">${c.progress}% complete</span>
              </div>
              <div>${c.progress >= 100 && c.lesson_count
                ? `<span class="pill ok">🎉 Completed</span>`
                : c.next_lesson ? `<a class="btn btn-sm" href="lesson.html?id=${c.next_lesson.id}">${c.completed_count ? "Continue" : "Start"}</a>` : ""}</div>
            </div>`).join("")
          : `<div class="empty">You haven't started any course yet.<br><a class="btn" style="margin-top:14px" href="index.html#courses">Find a course</a></div>`}
        </div>
      </section>
      <aside>
        <h2 style="margin-bottom:14px">Time spent – last 7 days</h2>
        <div class="card">
          <div class="chart">
            ${d.week.map((w) => `
              <div class="col" title="${DI.esc(w.day)}: ${DI.fmtTime(w.seconds)}">
                <span>${w.seconds ? DI.fmtTime(w.seconds).split(" ")[0] : ""}</span>
                <i style="height:${Math.round((w.seconds / maxDay) * 100)}%"></i>
                <span>${dayName(w.day)}</span>
              </div>`).join("")}
          </div>
        </div>
        <p class="muted small" style="margin-top:10px">Time is counted while a lesson is open on your screen.</p>
      </aside>
    </div>`;
})();
