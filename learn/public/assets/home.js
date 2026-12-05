(async () => {
  const user = await DI.layout("courses");
  if (user) {
    document.getElementById("heroActions").innerHTML =
      `<a href="/dashboard" class="btn">📊 Go to my dashboard</a><a href="#courses" class="btn btn-ghost">Browse courses</a>`;
  }
  const grid = document.getElementById("courseGrid");
  const search = document.getElementById("search");
  const category = document.getElementById("category");
  let courses = [];
  try {
    courses = (await DI.api("/courses")).courses;
  } catch (e) {
    grid.innerHTML = `<div class="empty">Could not load courses: ${DI.esc(e.message)}</div>`;
    return;
  }
  const cats = [...new Set(courses.map((c) => c.category).filter(Boolean))].sort();
  category.innerHTML += cats.map((c) => `<option>${DI.esc(c)}</option>`).join("");

  function render() {
    const term = search.value.trim().toLowerCase();
    const cat = category.value;
    const list = courses.filter((c) =>
      (!cat || c.category === cat) &&
      (!term || (c.title + " " + c.description + " " + c.category).toLowerCase().includes(term)));
    if (!courses.length) { grid.innerHTML = `<div class="empty">No courses yet. New courses are coming soon! 🚀</div>`; return; }
    if (!list.length) { grid.innerHTML = `<div class="empty">No courses match your search.</div>`; return; }
    grid.innerHTML = list.map((c) => `
      <a class="course-card" href="/course?id=${c.id}">
        ${DI.thumb(c)}
        <div class="body">
          <div class="meta">${c.category ? `<span class="pill brand">${DI.esc(c.category)}</span>` : ""}<span class="pill">${DI.esc(c.level)}</span></div>
          <h3>${DI.esc(c.title)}</h3>
          <p class="desc">${DI.esc(c.description)}</p>
          <div class="meta" style="margin-top:auto">
            <span>📚 ${c.lesson_count} lesson${c.lesson_count === 1 ? "" : "s"}</span>
            ${c.total_duration ? `<span>⏱ ${DI.fmtDuration(c.total_duration)}</span>` : ""}
          </div>
          ${c.enrolled ? `${DI.bar(c.progress)}<span class="small muted">${c.progress}% complete</span>` : ""}
        </div>
      </a>`).join("");
  }
  search.oninput = render;
  category.onchange = render;
  render();
})();
