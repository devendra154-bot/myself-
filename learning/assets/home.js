(async () => {
  const user = await DI.layout("courses");
  if (user) {
    document.getElementById("heroActions").innerHTML =
      `<a href="dashboard.html" class="btn">📊 My dashboard</a><a href="#courses" class="btn btn-light">Browse courses</a>`;
    document.getElementById("cta").querySelector(".btn").outerHTML = `<a class="btn" href="dashboard.html">Continue learning →</a>`;
  }
  const grid = document.getElementById("courseGrid");
  const search = document.getElementById("search");
  const chips = document.getElementById("chips");
  let courses = [];
  let cat = "";
  try {
    courses = (await DI.api("/courses")).courses;
  } catch (e) {
    grid.innerHTML = `<div class="empty">Could not load courses: ${DI.esc(e.message)}</div>`;
    return;
  }
  const lessons = courses.reduce((s, c) => s + c.lesson_count, 0);
  const secs = courses.reduce((s, c) => s + c.total_duration, 0);
  document.getElementById("stCourses").textContent = courses.length;
  document.getElementById("stLessons").textContent = lessons;
  document.getElementById("stHours").textContent = secs >= 3600 ? Math.round(secs / 3600) + "h+" : secs ? Math.max(1, Math.round(secs / 60)) + "m" : "0m";

  const cats = [...new Set(courses.map((c) => c.category).filter(Boolean))].sort();
  function paintChips() {
    chips.innerHTML = ["", ...cats].map((c) =>
      `<button class="chip ${c === cat ? "on" : ""}" data-cat="${DI.esc(c)}">${c ? DI.esc(c) : "All courses"}</button>`).join("");
  }
  chips.onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; cat = b.dataset.cat; paintChips(); render(); };
  if (cats.length) paintChips();

  function render() {
    const term = search.value.trim().toLowerCase();
    const list = courses.filter((c) =>
      (!cat || c.category === cat) &&
      (!term || (c.title + " " + c.description + " " + c.category).toLowerCase().includes(term)));
    if (!courses.length) { grid.innerHTML = `<div class="empty">No courses yet. New courses are coming soon! 🚀</div>`; return; }
    if (!list.length) { grid.innerHTML = `<div class="empty">No courses match your search.</div>`; return; }
    grid.innerHTML = list.map((c) => `
      <a class="course-card" href="course.html?id=${c.id}">
        ${DI.thumb(c)}
        <div class="body">
          <div class="meta">${c.category ? `<span class="pill brand">${DI.esc(c.category)}</span>` : ""}<span class="pill">${DI.esc(c.level)}</span></div>
          <h3>${DI.esc(c.title)}</h3>
          <p class="desc">${DI.esc(c.description)}</p>
          <div class="meta">
            <span>📚 ${c.lesson_count} lesson${c.lesson_count === 1 ? "" : "s"}</span>
            ${c.total_duration ? `<span>⏱ ${DI.fmtDuration(c.total_duration)}</span>` : ""}
          </div>
          ${c.enrolled ? `${DI.bar(c.progress)}<span class="small muted">${c.progress}% complete</span>` : ""}
          <div class="foot"><span class="small muted">${c.enrolled ? "Enrolled" : "Free"}</span>
            <span class="btn btn-sm">${c.enrolled ? (c.progress >= 100 ? "Review" : "Continue") : "Enroll now"}</span></div>
        </div>
      </a>`).join("");
  }
  search.oninput = render;
  document.getElementById("heroSearch").onsubmit = (e) => {
    e.preventDefault();
    search.value = document.getElementById("heroQ").value;
    render();
    document.getElementById("courses").scrollIntoView({ behavior: "smooth" });
  };
  render();
})();
