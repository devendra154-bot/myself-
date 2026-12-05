// Shared helpers for every page of the student website.
const DI = (() => {
  async function api(path, opts = {}) {
    const init = { method: opts.method || "GET", headers: {}, credentials: "same-origin" };
    if (opts.body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(opts.body);
    }
    if (opts.keepalive) init.keepalive = true;
    if (window.DI_BACKEND) return window.DI_BACKEND.student(init.method, path, opts.body);
    const res = await fetch("/api" + path, init);
    let data = {};
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return `${h}h ${m}m`;
    if (m) return `${m}m ${s ? s + "s" : ""}`.trim();
    return `${s}s`;
  }
  function fmtDuration(sec) {
    sec = Math.floor(Number(sec) || 0);
    if (!sec) return "";
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? `${h}h ${m}m` : `${Math.max(1, m)} min`;
  }
  function fmtDate(sqlDate) {
    if (!sqlDate) return "—";
    const raw = String(sqlDate);
    // "2026-12-05 07:53:04" (Node server, UTC) or ISO with a zone (Supabase)
    const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? raw : raw.replace(" ", "T") + "Z");
    return isNaN(d) ? sqlDate : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  // Thumbnails: a full URL (Supabase storage) or a file name served by the Node server.
  const thumbUrl = (t) => /^https?:\/\//.test(t) ? t : "/media/thumb/" + encodeURIComponent(t);
  const KIND_ICON = { video: "🎬", youtube: "▶️", text: "📄" };
  const thumb = (c, cls = "thumb") =>
    `<div class="${cls}">${c.thumbnail ? `<img src="${esc(thumbUrl(c.thumbnail))}" alt="" loading="lazy">` : "💡"}</div>`;
  const bar = (pct) => `<div class="bar${pct >= 100 ? " ok" : ""}"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></div>`;
  const param = (k) => new URLSearchParams(location.search).get(k);

  let toastTimer;
  function toast(text) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = text;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  let mePromise;
  const me = () => (mePromise ||= api("/me").then((d) => d.user).catch(() => null));

  async function logout() {
    await api("/logout", { method: "POST" }).catch(() => {});
    location.href = "index.html";
  }

  // Header + footer, same on every page.
  async function layout(active) {
    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    const user = await me();
    const site = await api("/site").catch(() => ({ adminUrl: "admin/" }));
    if (header) {
      header.innerHTML = `
        <nav class="container nav">
          <a href="index.html" class="logo">Dev<span>Inventor</span></a>
          <ul class="nav-links" id="navLinks">
            <li><a href="index.html#courses" class="${active === "courses" ? "active" : ""}">Courses</a></li>
            ${user ? `
              <li><a href="dashboard.html" class="${active === "dashboard" ? "active" : ""}">My Dashboard</a></li>
              <li class="hello">Hi, <b>${esc(user.name.split(" ")[0])}</b></li>
              <li><button class="btn btn-ghost btn-sm" id="logoutBtn">Log out</button></li>`
            : `
              <li><a href="login.html" class="${active === "login" ? "active" : ""}">Log in</a></li>
              <li><a href="signup.html" class="btn btn-sm">Sign up free</a></li>`}
          </ul>
          <button id="navToggle" aria-label="Menu">☰</button>
        </nav>`;
      header.querySelector("#navToggle").onclick = () => header.querySelector("#navLinks").classList.toggle("open");
      const lb = header.querySelector("#logoutBtn");
      if (lb) lb.onclick = logout;
    }
    if (footer) {
      footer.innerHTML = `
        <div class="container">
          <span>© ${new Date().getFullYear()} Dev Inventor · Learn by building</span>
          <span><a href="index.html">Courses</a> · <a href="${esc(site.adminUrl || "admin/")}">Admin panel</a></span>
        </div>`;
    }
    return user;
  }

  // Send people to log in, then bring them back here.
  function requireLogin(user) {
    if (user) return true;
    location.href = "login.html?next=" + encodeURIComponent((location.pathname.split("/").pop() || "index.html") + location.search);
    return false;
  }

  return { api, esc, fmtTime, fmtDuration, fmtDate, thumb, bar, param, toast, me, layout, requireLogin, KIND_ICON };
})();
