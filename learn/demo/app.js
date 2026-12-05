// Dev Inventor – interactive demo. Everything runs in the browser (data kept in localStorage),
// so it works as a free preview link. The real platform (learn/src) stores data on a server.
{
const KEY = "devinventor-demo-v2";
// Admin password is stored only as a salted PBKDF2 hash (never as plain text).
const ADMIN_EMAIL = "2464devendra@gmail.com";
const ADMIN_PW_HASH = "10ebf69daf7c766eadf47b3fa14e4a82:c487943b6b9f59e54f87149bb4627b7023a4fff5f2575fd09b9265572ed25c3b";
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const now = () => new Date().toISOString();
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(+sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m${s ? " " + s + "s" : ""}` : `${s}s`;
}
const fmtDur = (sec) => !sec ? "" : sec >= 3600 ? `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m` : `${Math.max(1, Math.round(sec / 60))} min`;
const fmtDate = (iso, t) => { if (!iso) return "—"; const d = new Date(iso); return t ? d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const bar = (p) => `<div class="bar${p >= 100 ? " ok" : ""}"><i style="width:${Math.min(100, Math.max(0, p))}%"></i></div>`;
const KIND = { video: "🎬", youtube: "▶️", text: "📄" };
const KIND_LABEL = { video: "🎬 Uploaded video", text: "📄 Text / code" };

// ---------------- sample data (shown once, marked as sample in the UI) ----------------
const CODE = {
  blink: "void setup() {\n  pinMode(2, OUTPUT);      // on-board LED\n}\n\nvoid loop() {\n  digitalWrite(2, HIGH);\n  delay(500);\n  digitalWrite(2, LOW);\n  delay(500);\n}",
  wifi: '#include <WiFi.h>\n\nconst char* ssid = "YOUR_WIFI";\nconst char* pass = "YOUR_PASSWORD";\n\nvoid setup() {\n  Serial.begin(115200);\n  WiFi.begin(ssid, pass);\n  while (WiFi.status() != WL_CONNECTED) {\n    delay(500);\n    Serial.print(".");\n  }\n  Serial.println(WiFi.localIP());\n}\n\nvoid loop() {}',
  dht: '#include <DHT.h>\nDHT dht(4, DHT11);\n\nvoid setup() {\n  Serial.begin(115200);\n  dht.begin();\n}\n\nvoid loop() {\n  float t = dht.readTemperature();\n  float h = dht.readHumidity();\n  Serial.printf("Temp: %.1f C  Humidity: %.0f %%\\n", t, h);\n  delay(2000);\n}',
  button: "const int BTN = 7, LED = 13;\n\nvoid setup() {\n  pinMode(BTN, INPUT_PULLUP);\n  pinMode(LED, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED, digitalRead(BTN) == LOW);\n}",
  serial: 'import serial\n\nport = serial.Serial("COM3", 115200, timeout=1)\nwhile True:\n    line = port.readline().decode().strip()\n    if line:\n        print("Arduino says:", line)',
};
function seed() {
  const d = { nextId: 100, users: [], courses: [], lessons: [], enroll: [], progress: {}, activity: {}, session: {} };
  d.users.push({ id: 1, name: "Devendra", email: ADMIN_EMAIL, pwHash: ADMIN_PW_HASH, role: "admin", created: daysAgo(30).toISOString(), last_login: null });
  const C = (id, title, category, level, description, cover, badge, published = 1) => d.courses.push({ id, title, category, level, description, cover, badge, thumb: null, published, created: daysAgo(20 - id).toISOString(), updated: daysAgo(3).toISOString() });
  C(1, "ESP32 IoT Masterclass", "IoT", "Beginner", "Build real IoT devices with the ESP32: connect to WiFi, read sensors and send live data to a dashboard. Every lesson comes with working source code.", "linear-gradient(135deg,#1e1b4b,#6d28d9)", "ESP32");
  C(2, "Arduino for Absolute Beginners", "Arduino", "Beginner", "Never touched electronics? Start here. LEDs, buttons, sensors and your first complete project, step by step.", "linear-gradient(135deg,#0f766e,#22d3ee)", "UNO");
  C(3, "Python for Electronics", "Python", "Intermediate", "Talk to your boards from Python: read serial data, plot it and automate your experiments.", "linear-gradient(135deg,#9a3412,#f59e0b)", "PY");
  let lid = 1;
  const L = (course, title, kind, dur, content, code = "", lang = "", files = []) =>
    d.lessons.push({ id: lid++, course, title, kind, video: kind === "video" ? "demo" : null, duration: dur, content, code, lang, files, pos: lid });
  L(1, "Introduction to ESP32", "video", 540, "What the ESP32 is, why it is great for IoT, and how to set up the Arduino IDE with the ESP32 board package.\nDocs: https://docs.espressif.com", CODE.blink, "Arduino C++", [{ name: "esp32-blink.zip", size: 18432 }]);
  L(1, "Connect to WiFi", "video", 720, "Connect the ESP32 to your home WiFi and print its IP address on the Serial Monitor.", CODE.wifi, "Arduino C++", [{ name: "wifi-connect.ino", size: 612 }]);
  L(1, "Read a DHT11 sensor", "text", 420, "Wiring: DHT11 VCC → 3.3V, GND → GND, DATA → GPIO 4.\nInstall the \"DHT sensor library\" from the Library Manager, then upload the code.", CODE.dht, "Arduino C++");
  L(1, "Send data to a live dashboard", "video", 900, "Publish the sensor readings over MQTT and watch them update live on a dashboard.");
  L(2, "What is an Arduino?", "video", 360, "A tour of the Arduino UNO board: pins, power and how a program runs.");
  L(2, "Blink your first LED", "text", 300, "Connect an LED with a 220Ω resistor to pin 13 and upload the classic Blink sketch.", CODE.blink.replace(/2,/g, "13,").replace("on-board LED", "pin 13"), "Arduino C++");
  L(2, "Read a push button", "video", 480, "Use INPUT_PULLUP so you don't need an external resistor.", CODE.button, "Arduino C++", [{ name: "button-circuit.pdf", size: 240000 }]);
  L(3, "Python basics for makers", "video", 600, "Variables, loops and functions – just enough Python to control hardware.");
  L(3, "Read Arduino data with pyserial", "text", 420, "Install with: pip install pyserial\nChange COM3 to your port (on Linux: /dev/ttyUSB0).", CODE.serial, "Python");
  // sample students with some progress, so the admin panel shows real-looking numbers
  const S = (id, name, email, ago, done, act) => {
    d.users.push({ id, name, email, pw: "student123", role: "student", created: daysAgo(ago).toISOString(), last_login: daysAgo(act[act.length - 1] ? 0 : 1).toISOString() });
    for (const [lessonId, t] of done) {
      const l = d.lessons.find((x) => x.id === lessonId);
      if (!d.enroll.some((e) => e.u === id && e.c === l.course)) d.enroll.push({ u: id, c: l.course, at: daysAgo(ago - 1).toISOString() });
      d.progress[`${id}-${lessonId}`] = { completed: t > 200, completed_at: t > 200 ? daysAgo(2).toISOString() : null, time: t, pos: 0, updated: daysAgo(1).toISOString() };
    }
    act.forEach((s, i) => { if (s) d.activity[`${id}|${dayKey(daysAgo(act.length - 1 - i))}`] = s; });
  };
  S(2, "Sneha Reddy", "sneha@example.com", 12, [[1, 560], [2, 760], [3, 430], [4, 120]], [600, 0, 900, 450, 0, 700, 220]);
  S(3, "Arjun Varma", "arjun@example.com", 8, [[5, 380], [6, 320]], [0, 300, 0, 0, 400, 0, 0]);
  S(4, "Priya Sharma", "priya@example.com", 4, [[1, 540], [8, 610], [9, 90]], [0, 0, 0, 800, 0, 450, 0]);
  return d;
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
if (!db || !db.users) db = seed();
{ // keep the admin account in step with the code, even for data saved by an older version
  const adm = db.users.find((x) => x.email === ADMIN_EMAIL);
  if (adm) { adm.role = "admin"; adm.pwHash = ADMIN_PW_HASH; delete adm.pw; }
  else db.users.unshift({ id: 1e6, name: "Devendra", email: ADMIN_EMAIL, pwHash: ADMIN_PW_HASH, role: "admin", created: now(), last_login: null });
  for (const x of db.users) if (x.email !== ADMIN_EMAIL && x.role === "admin") x.role = "student";
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked: keep working in memory */ } };
save();

// Uploaded videos live in IndexedDB (or memory if that is blocked).
const memVideos = new Map();
let idb = null;
try {
  const req = indexedDB.open("devinventor-demo-videos", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("v");
  req.onsuccess = () => { idb = req.result; };
} catch { idb = null; }
function putVideo(id, blob) {
  memVideos.set(id, blob);
  try { if (idb) idb.transaction("v", "readwrite").objectStore("v").put(blob, id); } catch { /* memory only */ }
}
function getVideo(id) {
  if (memVideos.has(id)) return Promise.resolve(memVideos.get(id));
  return new Promise((res) => {
    try {
      if (!idb) return res(null);
      const r = idb.transaction("v").objectStore("v").get(id);
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => res(null);
    } catch { res(null); }
  });
}

// ---------------- "server" logic ----------------
const me = () => db.users.find((u) => u.id === db.session.student) || null;
const adminUser = () => { const u = db.users.find((x) => x.id === db.session.admin); return u && u.role === "admin" && u.email === ADMIN_EMAIL ? u : null; };
const courseLessons = (cid) => db.lessons.filter((l) => l.course === cid).sort((a, b) => a.pos - b.pos);
const prog = (uid, lid) => db.progress[`${uid}-${lid}`];
function courseStats(uid, cid) {
  const ls = courseLessons(cid);
  let done = 0, time = 0, last = null;
  for (const l of ls) {
    const p = prog(uid, l.id);
    if (!p) continue;
    if (p.completed) done++;
    time += p.time;
    if (!last || p.updated > last) last = p.updated;
  }
  const next = ls.find((l) => !(prog(uid, l.id) || {}).completed) || null;
  return { total: ls.length, done, time, last, pct: ls.length ? Math.round((done / ls.length) * 100) : 0, next };
}
const enrolled = (uid, cid) => db.enroll.some((e) => e.u === uid && e.c === cid);
function enroll(uid, cid) { if (!enrolled(uid, cid)) { db.enroll.push({ u: uid, c: cid, at: now() }); save(); } }
const totalTime = (uid) => Object.entries(db.activity).filter(([k]) => k.startsWith(uid + "|")).reduce((s, [, v]) => s + v, 0);
const dayTime = (uid, day) => db.activity[`${uid}|${day}`] || 0;
function ensureProg(uid, lid) { return (db.progress[`${uid}-${lid}`] ||= { completed: false, completed_at: null, time: 0, pos: 0, updated: now() }); }
function addTime(uid, lid, secs, pos) {
  const p = ensureProg(uid, lid);
  p.time += secs; p.pos = pos; p.updated = now();
  const k = `${uid}|${dayKey()}`;
  db.activity[k] = (db.activity[k] || 0) + secs;
  save();
  return p.time;
}
function setComplete(uid, lid, val) {
  const p = ensureProg(uid, lid);
  p.completed = val; p.completed_at = val ? now() : null; p.updated = now();
  enroll(uid, db.lessons.find((l) => l.id === lid).course);
  save();
}
const published = () => db.courses.filter((c) => c.published).sort((a, b) => b.created.localeCompare(a.created));

// ---------------- UI helpers ----------------
const app = $("#app");
const thumb = (c, cls = "thumb") => `<div class="${cls}" style="background:${c.thumb ? "#000" : c.cover}">${c.thumb ? `<img src="${esc(c.thumb)}" alt="">` : `<span class="cover-badge">${esc(c.badge || c.title.slice(0, 3).toUpperCase())}</span>`}</div>`;
let toastT;
function toast(t) {
  let el = $(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = t; el.classList.remove("hidden");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.add("hidden"), 2600);
}
// confirm() is blocked in the preview frame, so use our own dialog.
function ask(text, okLabel = "Delete") {
  return new Promise((resolve) => {
    const m = document.createElement("div");
    m.className = "modal";
    m.innerHTML = `<div class="card"><p>${esc(text)}</p><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px">
      <button class="btn btn-ghost btn-sm" data-r="0">Cancel</button><button class="btn btn-sm" data-r="1">${esc(okLabel)}</button></div></div>`;
    m.onclick = (e) => { const b = e.target.closest("[data-r]"); if (b || e.target === m) { m.remove(); resolve(b && b.dataset.r === "1"); } };
    document.body.appendChild(m);
  });
}
const go = (name) => { if (location.hash === "#" + name) render(); else location.hash = name; };

let cleanup = [];
function onLeave(fn) { cleanup.push(fn); }

// ---------------- student layout ----------------
function page(active, inner) {
  const u = me();
  app.innerHTML = `
    <div class="demo-note">Preview demo · data is saved only in this browser · <a href="#admin">Admin panel</a> · <button class="linkish" id="resetDemo">Reset demo</button></div>
    <header><nav class="container nav">
      <a href="#home" class="logo">Dev<span>Inventor</span></a>
      <ul class="nav-links" id="navLinks">
        <li><a href="#home" class="${active === "home" ? "active" : ""}">Courses</a></li>
        ${u ? `<li><a href="#dashboard" class="${active === "dashboard" ? "active" : ""}">My Dashboard</a></li>
              <li class="hello">Hi, <b>${esc(u.name.split(" ")[0])}</b></li>
              <li><button class="btn btn-ghost btn-sm" id="logoutBtn">Log out</button></li>`
            : `<li><a href="#login" class="${active === "login" ? "active" : ""}">Log in</a></li><li><a href="#signup" class="btn btn-sm">Sign up free</a></li>`}
      </ul>
      <button id="navToggle" aria-label="Menu">☰</button>
    </nav></header>
    ${inner}
    <footer><div class="container"><span>© ${new Date().getFullYear()} Dev Inventor · Learn by building</span><span><a href="#home">Courses</a> · <a href="#admin">Admin panel</a></span></div></footer>`;
  $("#navToggle").onclick = () => $("#navLinks").classList.toggle("open");
  const lo = $("#logoutBtn");
  if (lo) lo.onclick = () => { db.session.student = null; save(); toast("Logged out"); go("home"); };
  $("#resetDemo").onclick = async () => {
    if (!(await ask("Reset the demo? All accounts, courses and progress you made here will be removed.", "Reset"))) return;
    db = seed(); save(); memVideos.clear(); toast("Demo reset"); go("home");
  };
}
let afterLogin = "dashboard";
function needLogin(next) { if (me()) return true; afterLogin = next; toast("Please log in or sign up first"); go("login"); return false; }

// ---------------- home ----------------
function home() {
  const u = me();
  const cs = published();
  const lessons = cs.reduce((s, c) => s + courseLessons(c.id).length, 0);
  const secs = cs.reduce((s, c) => s + courseLessons(c.id).reduce((a, l) => a + (l.duration || 0), 0), 0);
  page("home", `<main>
    <section class="hero"><div class="container hero-grid">
      <div>
        <span class="badge">🎓 Dev Inventor · Learning Platform</span>
        <h1>Learn. Build.<br><span class="grad-text">Invent.</span></h1>
        <p>Video courses on embedded systems, IoT and coding, with step-by-step lessons and ready-to-use source code. Sign up free and track your progress.</p>
        <form class="hero-search" id="heroSearch" role="search"><span aria-hidden="true">🔍</span>
          <input id="heroQ" type="search" placeholder="Search a course… e.g. ESP32, Arduino, Python" aria-label="Search courses"><button aria-label="Search">→</button></form>
        <div class="actions">${u ? `<a href="#dashboard" class="btn">📊 My dashboard</a><a href="#courses" class="btn btn-light" id="toCourses">Browse courses</a>`
          : `<a href="#courses" class="btn" id="toCourses">Explore courses →</a><a href="#signup" class="btn btn-light">✉ Sign up free</a>`}</div>
        <div class="connect"><span><b>✓</b> Free to join</span><span><b>✓</b> Learn at your pace</span><span><b>✓</b> Source code included</span></div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="orb" style="width:22px;height:22px;left:30%;top:-6px"></span>
        <span class="orb" style="width:14px;height:14px;right:24%;top:120px;animation-delay:-2s"></span>
        <div class="code-win"><div class="dots"><i></i><i></i><i></i></div><pre><span class="c">// Blink an LED with ESP32</span>
<span class="k">void</span> <span class="f">setup</span>() {
  <span class="f">pinMode</span>(<span class="s">2</span>, OUTPUT);
}
<span class="k">void</span> <span class="f">loop</span>() {
  <span class="f">digitalWrite</span>(<span class="s">2</span>, HIGH);
  <span class="f">delay</span>(<span class="s">500</span>);
  <span class="f">digitalWrite</span>(<span class="s">2</span>, LOW);
  <span class="f">delay</span>(<span class="s">500</span>);
}</pre></div>
        <div class="float f1">{ }</div><div class="float f2">&lt;/&gt;</div><div class="float f3">⚡</div>
        <div class="books"><span>ARDUINO</span><span>ESP32</span><span>PYTHON</span><span>IoT</span></div>
      </div>
    </div></section>
    <div class="sheet">
      <section class="container"><div class="grid grid-stats">
        <div class="stat"><div class="v">${cs.length}</div><div class="k">Courses</div><span class="ic">📚</span></div>
        <div class="stat"><div class="v">${lessons}</div><div class="k">Lessons</div><span class="ic">🎬</span></div>
        <div class="stat"><div class="v">${secs >= 3600 ? Math.round(secs / 3600) + "h+" : Math.round(secs / 60) + "m"}</div><div class="k">Of content</div><span class="ic">⏱</span></div>
        <div class="stat"><div class="v">100%</div><div class="k">Free to sign up</div><span class="ic">🎓</span></div>
      </div></section>
      <section class="section container">
        <div class="center-head"><span class="eyebrow">What you'll learn</span><h2>Technologies we teach</h2></div>
        <div class="tech"><div><b>🔌</b>Arduino</div><div><b>📶</b>ESP32</div><div><b>🍓</b>Raspberry Pi</div><div><b>🌐</b>IoT</div><div><b>🐍</b>Python</div>
          <div><b>©️</b>C / C++</div><div><b>🟨</b>JavaScript</div><div><b>🧩</b>PCB Design</div><div><b>🤖</b>Robotics</div><div><b>📱</b>Apps</div></div>
      </section>
      <section class="section container" id="coursesSec" style="padding-top:10px">
        <div class="section-head"><div><span class="eyebrow">Courses</span><h2>Explore our courses</h2></div>
          <div class="filters"><input id="search" type="search" placeholder="Search courses…" aria-label="Search courses"></div></div>
        <div class="chips" id="chips"></div>
        <div id="grid" class="grid grid-courses"></div>
      </section>
      <section class="container" style="padding-bottom:56px"><div class="cta">
        <div><span class="eyebrow" style="background:rgba(255,255,255,.15);color:#fff">Let's build</span><h2 style="margin-top:8px">Have a project idea?</h2>
          <p>Create a free account and start learning by building real projects today.</p></div>
        <a class="btn" href="${u ? "#dashboard" : "#signup"}">${u ? "Continue learning →" : "Start learning free →"}</a></div></section>
    </div></main>`);
  let cat = "";
  const cats = [...new Set(cs.map((c) => c.category).filter(Boolean))].sort();
  const chips = $("#chips");
  const paintChips = () => { chips.innerHTML = ["", ...cats].map((c) => `<button class="chip ${c === cat ? "on" : ""}" data-cat="${esc(c)}">${c ? esc(c) : "All courses"}</button>`).join(""); };
  chips.onclick = (e) => { const b = e.target.closest(".chip"); if (b) { cat = b.dataset.cat; paintChips(); draw(); } };
  paintChips();
  const draw = () => {
    const t = $("#search").value.trim().toLowerCase();
    const list = cs.filter((c) => (!cat || c.category === cat) && (!t || (c.title + " " + c.description + " " + c.category).toLowerCase().includes(t)));
    $("#grid").innerHTML = !cs.length ? `<div class="empty">No courses yet. New courses are coming soon! 🚀</div>` : !list.length ? `<div class="empty">No courses match your search.</div>` :
      list.map((c) => {
        const ls = courseLessons(c.id), st = u ? courseStats(u.id, c.id) : null, en = u && enrolled(u.id, c.id);
        const dur = ls.reduce((s, l) => s + (l.duration || 0), 0);
        return `<a class="course-card" href="#course-${c.id}">${thumb(c)}<div class="body">
          <div class="meta">${c.category ? `<span class="pill brand">${esc(c.category)}</span>` : ""}<span class="pill">${esc(c.level)}</span></div>
          <h3>${esc(c.title)}</h3><p class="desc">${esc(c.description)}</p>
          <div class="meta"><span>📚 ${ls.length} lesson${ls.length === 1 ? "" : "s"}</span>${dur ? `<span>⏱ ${fmtDur(dur)}</span>` : ""}</div>
          ${en ? `${bar(st.pct)}<span class="small muted">${st.pct}% complete</span>` : ""}
          <div class="foot"><span class="small muted">${en ? "Enrolled" : "Free"}</span><span class="btn btn-sm">${en ? (st.pct >= 100 ? "Review" : "Continue") : "Enroll now"}</span></div>
        </div></a>`;
      }).join("");
  };
  $("#search").oninput = draw;
  const toCourses = (e) => { if (e) e.preventDefault(); $("#coursesSec").scrollIntoView({ behavior: "smooth" }); };
  $("#toCourses").onclick = toCourses;
  $("#heroSearch").onsubmit = (e) => { e.preventDefault(); $("#search").value = $("#heroQ").value; draw(); toCourses(); };
  draw();
}

// ---------------- login / signup ----------------
function authPage(mode) {
  if (me()) return go("dashboard");
  const su = mode === "signup";
  page("login", `<div class="page-band"></div><main><div class="container auth-wrap"><form class="card auth-card" id="f" novalidate>
    <h1>${su ? "Create your account" : "Welcome back 👋"}</h1><p class="muted">${su ? "Free forever. Takes 20 seconds." : "Log in to continue learning."}</p>
    ${su ? `<label for="name">Full name</label><input id="name" name="name" autocomplete="name">` : ""}
    <label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email">
    <label for="password">Password${su ? ' <span class="muted small">(at least 6 characters)</span>' : ""}</label><input id="password" name="password" type="password" autocomplete="${su ? "new" : "current"}-password">
    <button class="btn" type="submit">${su ? "Sign up" : "Log in"}</button><div id="msg"></div>
    <p class="switch">${su ? 'Already have an account? <a href="#login">Log in</a>' : 'New here? <a href="#signup">Create a free account</a>'}</p>
    ${su ? "" : `<p class="switch small">Sample student: sneha@example.com / student123</p>`}
  </form></div></main>`);
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const email = String(f.email || "").trim().toLowerCase(), pw = String(f.password || "");
    const err = (m) => { $("#msg").innerHTML = `<div class="msg error">${esc(m)}</div>`; };
    let user;
    if (su) {
      const name = String(f.name || "").trim();
      if (name.length < 2) return err("Please enter your full name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Please enter a valid email address.");
      if (pw.length < 6) return err("Password must be at least 6 characters.");
      if (email === ADMIN_EMAIL) return err("This email is reserved. Please use a different email.");
      if (db.users.some((u) => u.email === email)) return err("An account with this email already exists. Please log in.");
      user = { id: db.nextId++, name, email, pw, role: "student", created: now(), last_login: now() };
      db.users.push(user);
    } else {
      user = db.users.find((u) => u.email === email && u.pw === pw);
      if (!user) return err("Wrong email or password.");
      user.last_login = now();
    }
    db.session.student = user.id; save();
    toast(su ? `Welcome, ${user.name.split(" ")[0]}! 🎉` : "Logged in");
    const next = afterLogin; afterLogin = "dashboard"; go(next);
  };
}

// ---------------- dashboard ----------------
function dashboard() {
  const u = me();
  if (!needLogin("dashboard")) return;
  const courses = db.enroll.filter((e) => e.u === u.id).map((e) => ({ c: db.courses.find((c) => c.id === e.c), at: e.at })).filter((x) => x.c && x.c.published)
    .map((x) => ({ ...x, st: courseStats(u.id, x.c.id) })).sort((a, b) => (b.st.last || b.at).localeCompare(a.st.last || a.at));
  const week = Array.from({ length: 7 }, (_, i) => { const d = daysAgo(6 - i); return { d, s: dayTime(u.id, dayKey(d)) }; });
  const maxDay = Math.max(60, ...week.map((w) => w.s));
  const done = Object.entries(db.progress).filter(([k, p]) => k.startsWith(u.id + "-") && p.completed).length;
  const cont = (courses.find((x) => x.st.next) || {}).st;
  const initials = u.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  page("dashboard", `<div class="page-band"></div><main class="container">
    <div class="welcome"><div style="display:flex;gap:16px;align-items:center"><div class="avatar">${esc(initials)}</div>
      <div><h1>Hi, ${esc(u.name)} 👋</h1><p class="muted small">${esc(u.email)} · Member since ${fmtDate(u.created)}</p></div></div>
      ${cont ? `<a class="btn" href="#lesson-${cont.next.id}">▶ Continue: ${esc(cont.next.title)}</a>` : `<a class="btn" href="#home">Browse courses</a>`}</div>
    <div class="grid grid-stats">
      <div class="stat"><div class="v">${fmtTime(totalTime(u.id))}</div><div class="k">Total time spent learning</div><span class="ic">⏱</span></div>
      <div class="stat"><div class="v">${fmtTime(week[6].s)}</div><div class="k">Today</div><span class="ic">📅</span></div>
      <div class="stat"><div class="v">${fmtTime(week.reduce((s, w) => s + w.s, 0))}</div><div class="k">Last 7 days</div><span class="ic">🗓</span></div>
      <div class="stat"><div class="v">${done}</div><div class="k">Lessons completed</div><span class="ic">✅</span></div>
      <div class="stat"><div class="v">${courses.filter((x) => x.st.total && x.st.done >= x.st.total).length} / ${courses.length}</div><div class="k">Courses completed</div><span class="ic">🎓</span></div>
    </div>
    <div class="two-col" style="margin:24px 0 56px">
      <section><h2 style="margin-bottom:14px">My courses</h2><div class="grid" style="gap:12px">
        ${courses.length ? courses.map(({ c, st }) => `<div class="my-course">${thumb(c)}<div>
          <h3><a href="#course-${c.id}">${esc(c.title)}</a></h3>
          <div class="meta" style="margin:4px 0 8px"><span>✅ ${st.done}/${st.total} lessons</span><span>⏱ ${fmtTime(st.time)} spent</span>${st.last ? `<span>Last active ${fmtDate(st.last)}</span>` : ""}</div>
          ${bar(st.pct)}<span class="small muted">${st.pct}% complete</span></div>
          <div>${st.pct >= 100 && st.total ? `<span class="pill ok">🎉 Completed</span>` : st.next ? `<a class="btn btn-sm" href="#lesson-${st.next.id}">${st.done ? "Continue" : "Start"}</a>` : ""}</div></div>`).join("")
          : `<div class="empty">You haven't started any course yet.<br><a class="btn" style="margin-top:14px" href="#home">Find a course</a></div>`}
      </div></section>
      <aside><h2 style="margin-bottom:14px">Time spent – last 7 days</h2><div class="card"><div class="chart">
        ${week.map((w) => `<div class="col" title="${fmtTime(w.s)}"><span>${w.s ? fmtTime(w.s).split(" ")[0] : ""}</span><i style="height:${Math.round((w.s / maxDay) * 100)}%"></i><span>${w.d.toLocaleDateString(undefined, { weekday: "short" })}</span></div>`).join("")}
      </div></div><p class="muted small" style="margin-top:10px">Time is counted while a lesson is open on your screen.</p></aside>
    </div></main>`);
}

// ---------------- course page ----------------
function coursePage(id) {
  const c = db.courses.find((x) => x.id === id && x.published);
  if (!c) return notFound();
  const u = me(), ls = courseLessons(c.id), st = u ? courseStats(u.id, c.id) : null;
  const total = ls.reduce((s, l) => s + (l.duration || 0), 0);
  let action;
  if (!ls.length) action = `<p class="muted">Lessons are coming soon.</p>`;
  else if (!u) action = `<button class="btn" id="startBtn">Sign up to start learning</button><p class="small muted" style="margin-top:8px">Already have an account? <a href="#login" id="loginLink">Log in</a></p>`;
  else if (st.pct >= 100) action = `<span class="pill ok">🎉 You completed this course</span> <a class="btn btn-ghost btn-sm" href="#lesson-${ls[0].id}">Watch again</a>`;
  else action = `<a class="btn" href="#lesson-${(st.next || ls[0]).id}">${st.done ? "▶ Continue learning" : "▶ Start course"}</a>`;
  page("home", `<div class="page-band"></div><main class="container">
    <div class="course-hero"><div>
      <a href="#home" class="small">← All courses</a>
      <div class="meta" style="margin-top:12px">${c.category ? `<span class="pill brand">${esc(c.category)}</span>` : ""}<span class="pill">${esc(c.level)}</span></div>
      <h1>${esc(c.title)}</h1>
      <div class="meta" style="margin-bottom:16px"><span>📚 ${ls.length} lessons</span>${total ? `<span>⏱ ${fmtDur(total)}</span>` : ""}</div>
      ${u && ls.length ? `<div class="card" style="padding:16px;margin-bottom:16px"><div style="display:flex;justify-content:space-between;margin-bottom:8px;gap:10px;flex-wrap:wrap" class="small">
        <b>Your progress: ${st.pct}%</b><span class="muted">${st.done}/${st.total} lessons · ${fmtTime(st.time)} spent</span></div>${bar(st.pct)}</div>` : ""}
      ${action}</div>${thumb(c)}</div>
    ${c.description ? `<section class="block card"><h2>About this course</h2><p class="prewrap muted">${esc(c.description)}</p></section>` : ""}
    <section class="block" style="margin-bottom:56px"><h2 style="margin-bottom:12px">Lessons</h2><ol class="lesson-list">
      ${ls.map((l, i) => { const d = u && (prog(u.id, l.id) || {}).completed; return `<li><a href="#lesson-${l.id}" class="${d ? "done" : ""}">
        <span class="num">${d ? "✓" : i + 1}</span><span class="t">${KIND[l.kind] || ""} ${esc(l.title)}</span>
        ${l.code || (l.files || []).length ? `<span class="pill">💻 code</span>` : ""}${l.duration ? `<span class="small muted">${fmtDur(l.duration)}</span>` : ""}${!u ? `<span class="small muted">🔒</span>` : ""}</a></li>`; }).join("") || `<li class="empty">No lessons yet.</li>`}
    </ol></section></main>`);
  const sb = $("#startBtn"), ll = $("#loginLink");
  if (sb) sb.onclick = () => { afterLogin = "course-" + c.id; go("signup"); };
  if (ll) ll.onclick = (e) => { e.preventDefault(); afterLogin = "course-" + c.id; go("login"); };
}

// ---------------- lesson page (video, code, time tracking) ----------------
async function lessonPage(id) {
  const L = db.lessons.find((l) => l.id === id);
  const c = L && db.courses.find((x) => x.id === L.course && x.published);
  if (!L || !c) return notFound();
  if (!needLogin("lesson-" + id)) return;
  const u = me();
  enroll(u.id, c.id);
  const p = ensureProg(u.id, L.id); save();
  const ls = courseLessons(c.id), idx = ls.findIndex((l) => l.id === L.id);
  const prev = ls[idx - 1], next = ls[idx + 1];
  const linkify = (t) => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  let src = null;
  if (L.kind === "video") {
    if (L.video === "demo") src = window.DEMO_VIDEO;
    else { const blob = await getVideo(L.video); if (blob) { src = URL.createObjectURL(blob); onLeave(() => URL.revokeObjectURL(src)); } }
  }
  page("home", `<div class="page-band"></div><main class="container"><div class="lesson-layout"><div>
    <a href="#course-${c.id}" class="small">← ${esc(c.title)}</a>
    ${L.kind === "video" ? `<div style="margin-top:12px" class="player">${src ? `<video id="video" controls playsinline preload="metadata" src="${esc(src)}"></video>` : `<div class="empty" style="height:100%;display:flex;align-items:center;justify-content:center;border:0;border-radius:0">This video was uploaded in another browser session.</div>`}</div>` : ""}
    <h1 class="lesson-title">${KIND[L.kind] || ""} ${esc(L.title)}</h1>
    <div class="lesson-bar"><span class="muted small" id="timeInfo">⏱ You've spent ${fmtTime(p.time)} on this lesson</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${prev ? `<a class="btn btn-ghost btn-sm" href="#lesson-${prev.id}">← Previous</a>` : ""}
        <button class="btn btn-sm" id="completeBtn"></button>${next ? `<a class="btn btn-sm" href="#lesson-${next.id}">Next →</a>` : ""}</div></div>
    ${L.content ? `<section class="block card"><h2>📝 Notes</h2><div class="prewrap">${linkify(L.content)}</div></section>` : ""}
    ${L.code ? `<section class="block"><h2>💻 Source code ${L.lang ? `<span class="pill">${esc(L.lang)}</span>` : ""}</h2><div class="code-box"><button class="btn btn-ghost btn-sm copy" id="copyBtn">Copy</button><pre><code>${esc(L.code)}</code></pre></div></section>` : ""}
    ${(L.files || []).length ? `<section class="block"><h2>📦 Downloads</h2><ul class="files">${L.files.map((f) => `<li><a href="#lesson-${L.id}" class="dl"><span>⬇️ ${esc(f.name)}</span><span class="muted small">${fmtSize(f.size)}</span></a></li>`).join("")}</ul></section>` : ""}
  </div>
  <aside class="side card" style="padding:16px"><div class="small" style="display:flex;justify-content:space-between;margin-bottom:6px"><b>Course progress</b><span id="pctText"></span></div><div id="pctBar"></div>
    <ol class="lesson-list" style="margin-top:14px" id="outline"></ol></aside></div></main>`);
  const paint = () => {
    const st = courseStats(u.id, c.id), done = (prog(u.id, L.id) || {}).completed;
    $("#pctText").textContent = st.pct + "%"; $("#pctBar").innerHTML = bar(st.pct);
    const b = $("#completeBtn"); b.textContent = done ? "✓ Completed" : "Mark as complete"; b.className = `btn btn-sm ${done ? "btn-ghost" : "btn-ok"}`;
    $("#outline").innerHTML = ls.map((o, i) => { const d = (prog(u.id, o.id) || {}).completed; return `<li><a href="#lesson-${o.id}" class="${d ? "done" : ""} ${o.id === L.id ? "current" : ""}"><span class="num">${d ? "✓" : i + 1}</span><span class="t small">${esc(o.title)}</span></a></li>`; }).join("");
    return st;
  };
  const complete = (val) => {
    if (!!(prog(u.id, L.id) || {}).completed === val) return;
    setComplete(u.id, L.id, val);
    const st = paint();
    toast(val ? (st.pct >= 100 ? "🎉 Course completed!" : "✅ Lesson completed") : "Marked as not complete");
  };
  $("#completeBtn").onclick = () => complete(!(prog(u.id, L.id) || {}).completed);
  paint();
  const cb = $("#copyBtn");
  if (cb) cb.onclick = async () => { try { await navigator.clipboard.writeText(L.code); toast("Code copied"); } catch { toast("Select the code and copy it manually"); } };
  document.querySelectorAll(".dl").forEach((a) => (a.onclick = (e) => { e.preventDefault(); toast("Downloads work on the real website – this preview can't save files"); }));
  const video = $("#video");
  if (video) {
    video.addEventListener("loadedmetadata", () => { if (p.pos > 3 && p.pos < video.duration - 3) video.currentTime = p.pos; }, { once: true });
    video.addEventListener("timeupdate", () => { if (video.duration && video.currentTime / video.duration >= 0.9) complete(true); });
  }
  // time spent: counted while the tab is visible and the student is active (or the video plays)
  let pending = 0, last = Date.now();
  const act = () => { last = Date.now(); };
  const evs = ["mousemove", "keydown", "scroll", "touchstart", "click"];
  evs.forEach((e) => addEventListener(e, act, { passive: true }));
  const tick = setInterval(() => {
    const playing = video && !video.paused && !video.ended;
    if (document.visibilityState === "visible" && (Date.now() - last < 300000 || playing)) pending++;
  }, 1000);
  const flush = () => {
    if (!pending) return;
    const t = addTime(u.id, L.id, pending, video ? Math.floor(video.currentTime) : 0);
    pending = 0;
    const ti = $("#timeInfo"); if (ti) ti.textContent = `⏱ You've spent ${fmtTime(t)} on this lesson`;
  };
  const fl = setInterval(flush, 5000);
  onLeave(() => { flush(); clearInterval(tick); clearInterval(fl); evs.forEach((e) => removeEventListener(e, act)); });
}

function notFound() {
  page("", `<div class="page-band"></div><main class="container"><div class="empty" style="margin:40px 0"><h1>Not found</h1><p>This page doesn't exist.</p><p style="margin-top:14px"><a class="btn" href="#home">Go to courses</a></p></div></main>`);
}

// ---------------- admin panel ----------------
function adminLogin() {
  app.innerHTML = `<div class="login-wrap"><form class="card auth-card" id="f">
    <a class="logo" href="#home">Dev<span>Inventor</span></a><h1 style="margin-top:14px">Admin login 🛠</h1>
    <p class="muted">Control panel for courses, videos and students.</p>
    <label for="aemail">Admin email</label><input id="aemail" name="email" type="email" autocomplete="username">
    <label for="apw">Password</label><input id="apw" name="password" type="password" autocomplete="current-password">
    <button class="btn" type="submit">Log in</button><div id="msg"></div>
    <p class="switch"><a href="#home">← Back to the student website</a></p></form></div>`;
  $("#f").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Checking…";
    const em = String(f.email).trim().toLowerCase();
    const fail = (m) => { btn.disabled = false; btn.textContent = "Log in"; $("#msg").innerHTML = `<div class="msg error">${esc(m)}</div>`; };
    if (em !== ADMIN_EMAIL) return fail("Only the Dev Inventor owner's email has access to the admin panel.");
    const u = db.users.find((x) => x.role === "admin" && x.email === ADMIN_EMAIL);
    if (!u) return fail("Admin account missing. Use “Reset demo” at the top of the student website.");
    const ok = await checkPassword(String(f.password || ""), u.pwHash);
    if (!ok) return fail("Wrong password. Passwords are case-sensitive – check capital letters.");
    btn.disabled = false; btn.textContent = "Log in";
    u.last_login = now(); db.session.admin = u.id; save(); render();
  };
}
// PBKDF2-HMAC-SHA256. Uses the browser's crypto when available; otherwise a pure-JS
// version (some preview frames switch crypto.subtle off).
const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const H0 = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
const Wb = new Uint32Array(64);
function compress(st, blk) { // st: Uint32Array(8), blk: 16 words
  for (let i = 0; i < 16; i++) Wb[i] = blk[i];
  for (let i = 16; i < 64; i++) {
    const a = Wb[i - 15], b = Wb[i - 2];
    Wb[i] = (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + Wb[i - 16] + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10)) + Wb[i - 7] | 0;
  }
  let [a, b, c, d, e, f, g, h] = st;
  for (let i = 0; i < 64; i++) {
    const t1 = h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K256[i] + Wb[i] | 0;
    const t2 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c)) | 0;
    h = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
  }
  st[0] += a; st[1] += b; st[2] += c; st[3] += d; st[4] += e; st[5] += f; st[6] += g; st[7] += h;
}
function sha256Bytes(bytes) { // generic SHA-256 for short inputs
  const len = bytes.length, total = ((len + 9 + 63) >> 6) << 6, buf = new Uint8Array(total);
  buf.set(bytes); buf[len] = 0x80;
  const dv = new DataView(buf.buffer); dv.setUint32(total - 4, len * 8); dv.setUint32(total - 8, Math.floor(len / 0x20000000));
  const st = new Uint32Array(H0), blk = new Uint32Array(16);
  for (let o = 0; o < total; o += 64) { for (let i = 0; i < 16; i++) blk[i] = dv.getUint32(o + i * 4); compress(st, blk); }
  return st;
}
function pbkdf2Js(pwBytes, salt, iterations) {
  let key = pwBytes;
  if (key.length > 64) { const h = sha256Bytes(key); key = new Uint8Array(32); new DataView(key.buffer).setUint32(0, 0); for (let i = 0; i < 8; i++) new DataView(key.buffer).setUint32(i * 4, h[i]); }
  const pad = (x) => { const b = new Uint8Array(64); b.set(key); for (let i = 0; i < 64; i++) b[i] ^= x; const st = new Uint32Array(H0), dv = new DataView(b.buffer), blk = new Uint32Array(16); for (let i = 0; i < 16; i++) blk[i] = dv.getUint32(i * 4); compress(st, blk); return st; };
  const inner = pad(0x36), outer = pad(0x5c);
  // HMAC of a 32-byte value: one block each for inner and outer (precomputed pad states)
  const blk = new Uint32Array(16);
  const hmac32 = (u) => {
    const st = new Uint32Array(inner);
    for (let i = 0; i < 8; i++) blk[i] = u[i]; blk[8] = 0x80000000; for (let i = 9; i < 15; i++) blk[i] = 0; blk[15] = (64 + 32) * 8;
    compress(st, blk);
    const st2 = new Uint32Array(outer);
    for (let i = 0; i < 8; i++) blk[i] = st[i]; blk[8] = 0x80000000; for (let i = 9; i < 15; i++) blk[i] = 0; blk[15] = (64 + 32) * 8;
    compress(st2, blk);
    return st2;
  };
  // first round: HMAC(salt || INT(1)) with a generic message
  const msg = new Uint8Array(64 + salt.length + 4); msg.set(key); for (let i = 0; i < 64; i++) msg[i] ^= 0x36; msg.set(salt, 64); msg[msg.length - 1] = 1;
  const ih = sha256Bytes(msg), ob = new Uint8Array(96); ob.set(key); for (let i = 0; i < 64; i++) ob[i] ^= 0x5c;
  const odv = new DataView(ob.buffer); for (let i = 0; i < 8; i++) odv.setUint32(64 + i * 4, ih[i]);
  let u = sha256Bytes(ob); const out = new Uint32Array(u);
  for (let n = 1; n < iterations; n++) { u = hmac32(u); for (let i = 0; i < 8; i++) out[i] ^= u[i]; }
  return [...out].map((w) => (w >>> 0).toString(16).padStart(8, "0")).join("");
}
async function checkPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored || "").split(":");
  if (!saltHex || !hashHex) return false;
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const pwBytes = new TextEncoder().encode(pw);
  try {
    if (!(globalThis.crypto && crypto.subtle)) throw new Error("no subtle");
    const key = await crypto.subtle.importKey("raw", pwBytes, "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" }, key, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("") === hashHex;
  } catch {
    await new Promise((r) => setTimeout(r, 30)); // let "Checking…" paint first
    return pbkdf2Js(pwBytes, salt, 310000) === hashHex;
  }
}
function shell(active, inner) {
  const it = (h, k, l) => `<a class="item ${active === k ? "active" : ""}" href="#${h}">${l}</a>`;
  app.innerHTML = `<div class="shell"><nav class="sidebar"><a class="logo" href="#admin">Dev<span>Inventor</span></a><div class="tagline">Admin control panel</div>
    ${it("admin", "home", "📊 Overview")}${it("admin-courses", "courses", "📚 Courses & videos")}${it("admin-students", "students", "👩‍🎓 Students")}
    <div class="bottom"><a class="btn btn-ghost btn-sm" href="#home">🌐 Open student website</a><button class="btn btn-ghost btn-sm" id="aout">Log out</button></div></nav>
    <main class="content">${inner}</main></div>`;
  $("#aout").onclick = () => { db.session.admin = null; save(); go("admin"); };
}
const students = () => db.users.filter((u) => u.role === "student");
function studentRow(u) {
  const ens = db.enroll.filter((e) => e.u === u.id);
  const totalL = ens.reduce((s, e) => s + courseLessons(e.c).length, 0);
  const done = Object.entries(db.progress).filter(([k, p]) => k.startsWith(u.id + "-") && p.completed).length;
  return { ...u, courses: ens.length, done, pct: totalL ? Math.round((done / totalL) * 100) : 0, time: totalTime(u.id) };
}
function studentsTable(list) {
  if (!list.length) return `<div class="empty">No students yet.</div>`;
  return `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Last login</th><th>Courses</th><th>Lessons done</th><th style="min-width:130px">Progress</th><th>Time spent</th></tr></thead><tbody>
    ${list.map(studentRow).map((u) => `<tr class="rowlink" data-href="admin-student-${u.id}"><td><b>${esc(u.name)}</b></td><td class="muted">${esc(u.email)}</td><td>${fmtDate(u.created)}</td><td>${fmtDate(u.last_login, true)}</td>
      <td>${u.courses}</td><td>${u.done}</td><td>${bar(u.pct)}<span class="small muted">${u.pct}%</span></td><td>${fmtTime(u.time)}</td></tr>`).join("")}</tbody></table></div>`;
}
function bindRows() { document.querySelectorAll(".rowlink").forEach((r) => (r.onclick = () => go(r.dataset.href))); }

function adminHome() {
  const a = adminUser(), st = students();
  const all = db.lessons.length, enr = db.enroll.length;
  const totalT = Object.values(db.activity).reduce((s, v) => s + v, 0);
  const doneAll = Object.values(db.progress).filter((p) => p.completed).length;
  const active = st.filter((u) => u.last_login && Date.now() - new Date(u.last_login) < 7 * 864e5).length;
  shell("home", `<div class="page-head"><h1>Welcome, ${esc(a.name)} 👋</h1><a class="btn" href="#admin-new">＋ New course</a></div>
    <div class="grid grid-stats">
      <div class="stat"><div class="v">${st.length}</div><div class="k">Students signed up</div><span class="ic">👩‍🎓</span></div>
      <div class="stat"><div class="v">${active}</div><div class="k">Active in last 7 days</div><span class="ic">🔥</span></div>
      <div class="stat"><div class="v">${db.courses.filter((c) => c.published).length} / ${db.courses.length}</div><div class="k">Published courses</div><span class="ic">📚</span></div>
      <div class="stat"><div class="v">${all}</div><div class="k">Lessons</div><span class="ic">🎬</span></div>
      <div class="stat"><div class="v">${enr}</div><div class="k">Enrollments</div><span class="ic">📝</span></div>
      <div class="stat"><div class="v">${doneAll}</div><div class="k">Lessons completed</div><span class="ic">✅</span></div>
      <div class="stat"><div class="v">${fmtTime(totalT)}</div><div class="k">Total learning time</div><span class="ic">⏱</span></div>
    </div>
    <h2 style="margin:28px 0 12px">Newest students</h2>${studentsTable([...st].sort((x, y) => y.created.localeCompare(x.created)).slice(0, 5))}
    <p class="small muted" style="margin-top:12px">Sneha, Arjun and Priya are sample students. Sign up on the student website and you'll appear here.</p>`);
  bindRows();
}
function adminCourses() {
  const cs = [...db.courses].sort((a, b) => b.created.localeCompare(a.created));
  shell("courses", `<div class="page-head"><h1>Courses & videos</h1><a class="btn" href="#admin-new">＋ New course</a></div>
    ${cs.length ? `<div class="table-wrap"><table><thead><tr><th></th><th>Course</th><th>Category</th><th>Lessons</th><th>Students</th><th>Status</th><th></th></tr></thead><tbody>
    ${cs.map((c) => `<tr><td>${thumb(c, "thumb-sm")}</td><td><a href="#admin-course-${c.id}"><b>${esc(c.title)}</b></a><div class="small muted">${esc(c.level)}</div></td><td>${esc(c.category) || "—"}</td>
      <td>${courseLessons(c.id).length}</td><td>${db.enroll.filter((e) => e.c === c.id).length}</td><td>${c.published ? '<span class="pill ok">Published</span>' : '<span class="pill">Draft</span>'}</td>
      <td><a class="btn btn-ghost btn-sm" href="#admin-course-${c.id}">Edit</a></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No courses yet.</div>`}`);
}
function courseForm(c) {
  const x = c || { title: "", description: "", category: "", level: "Beginner", published: 0 };
  return `<form id="cf" class="card"><h2>${c ? "Course details" : "New course"}</h2>
    <label>Title *</label><input name="title" maxlength="200" value="${esc(x.title)}" placeholder="e.g. ESP32 IoT from zero">
    <label>Description</label><textarea name="description" rows="4" placeholder="What will students learn?">${esc(x.description)}</textarea>
    <div class="row"><div><label>Category</label><input name="category" value="${esc(x.category)}" placeholder="e.g. IoT, Arduino, Python"></div>
      <div><label>Level</label><select name="level">${["Beginner", "Intermediate", "Advanced"].map((l) => `<option ${x.level === l ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <label>Thumbnail image <span class="muted small">(JPG/PNG, 16:9 looks best)</span></label><input type="file" name="thumbnail" accept="image/*">
    <label class="check"><input type="checkbox" name="published" ${x.published ? "checked" : ""}> Published (visible to students)</label>
    <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><button class="btn" type="submit">${c ? "Save changes" : "Create course"}</button>
      ${c ? `<a class="btn btn-ghost" href="#course-${c.id}">👁 View as student</a>` : ""}</div><div id="cmsg"></div></form>`;
}
function readImage(file) {
  return new Promise((res) => {
    if (!file || !file.size) return res(null);
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { // shrink so it fits in browser storage
      const cv = document.createElement("canvas"), w = 640, h = Math.round((img.height / img.width) * w) || 360;
      cv.width = w; cv.height = h; cv.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); res(cv.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}
function bindCourseForm(c) {
  $("#cf").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), title = String(fd.get("title") || "").trim();
    if (!title) { $("#cmsg").innerHTML = `<div class="msg error">Course title is required.</div>`; return; }
    const img = await readImage(fd.get("thumbnail"));
    const data = { title, description: String(fd.get("description") || ""), category: String(fd.get("category") || "").trim(), level: fd.get("level"), published: fd.get("published") ? 1 : 0, updated: now() };
    if (c) { Object.assign(c, data); if (img) c.thumb = img; save(); toast("Course saved"); render(); }
    else {
      const covers = ["linear-gradient(135deg,#1e1b4b,#6d28d9)", "linear-gradient(135deg,#0f766e,#22d3ee)", "linear-gradient(135deg,#9a3412,#f59e0b)", "linear-gradient(135deg,#831843,#ec4899)"];
      const nc = { id: db.nextId++, ...data, cover: covers[db.courses.length % covers.length], badge: title.split(/\s+/)[0].slice(0, 6).toUpperCase(), thumb: img, created: now() };
      db.courses.push(nc); save(); toast("Course created – now add lessons"); go("admin-course-" + nc.id);
    }
  };
}
function adminNew() { shell("courses", `<div class="page-head"><h1><a href="#admin-courses">Courses</a> / New</h1></div>${courseForm(null)}`); bindCourseForm(null); }
function adminCourse(id) {
  const c = db.courses.find((x) => x.id === id);
  if (!c) return go("admin-courses");
  const ls = courseLessons(c.id);
  const studs = db.enroll.filter((e) => e.c === c.id).map((e) => ({ u: db.users.find((x) => x.id === e.u), st: courseStats(e.u, c.id) })).filter((x) => x.u);
  shell("courses", `<div class="page-head"><h1><a href="#admin-courses">Courses</a> / ${esc(c.title)}</h1>${c.published ? '<span class="pill ok">Published</span>' : "<span class=\"pill\">Draft – students can't see it yet</span>"}</div>
    <div class="two-col"><div>
      <section class="card" style="margin-bottom:20px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2>Lessons (${ls.length})</h2><button class="btn btn-sm" id="addL">＋ Add lesson / video</button></div>
        <div id="lbox"></div><div class="grid" style="gap:8px;margin-top:14px" id="llist">
        ${ls.map((l, i) => `<div class="lesson-row" data-id="${l.id}"><span class="muted small" style="width:22px">${i + 1}</span>
          <div class="t"><b>${esc(l.title)}</b><span class="small muted">${KIND_LABEL[l.kind] || l.kind}${l.duration ? " · " + fmtTime(l.duration) : ""}${l.code ? " · 💻 code" : ""}${(l.files || []).length ? ` · 📦 ${l.files.length} file(s)` : ""}</span></div>
          <div class="acts"><button class="btn btn-ghost btn-sm" data-a="up" ${i === 0 ? "disabled" : ""}>↑</button><button class="btn btn-ghost btn-sm" data-a="down" ${i === ls.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn btn-ghost btn-sm" data-a="edit">Edit</button><button class="btn btn-danger btn-sm" data-a="del">Delete</button></div></div>`).join("") || `<div class="empty">No lessons yet. Click “Add lesson / video”.</div>`}
        </div></section>
      ${courseForm(c)}
      <section class="card danger-zone" style="margin-top:20px"><h2>Delete course</h2><p class="muted small">Deletes the course, its lessons and student progress.</p><button class="btn btn-danger" style="margin-top:12px" id="delC">Delete this course</button></section>
    </div><aside><section class="card"><h2>Students in this course (${studs.length})</h2>
      ${studs.length ? `<div class="grid" style="gap:12px;margin-top:12px">${studs.map(({ u, st }) => `<a href="#admin-student-${u.id}" style="color:var(--text)"><div style="display:flex;justify-content:space-between" class="small"><b>${esc(u.name)}</b><span class="muted">${st.pct}% · ${fmtTime(st.time)}</span></div>${bar(st.pct)}</a>`).join("")}</div>` : `<p class="muted small" style="margin-top:8px">Nobody has enrolled yet.</p>`}
    </section></aside></div>`);
  bindCourseForm(c);
  $("#addL").onclick = () => lessonForm(c, null);
  $("#delC").onclick = async () => {
    if (!(await ask(`Delete "${c.title}" and everything in it?`))) return;
    const ids = new Set(ls.map((l) => l.id));
    db.lessons = db.lessons.filter((l) => !ids.has(l.id));
    db.enroll = db.enroll.filter((e) => e.c !== c.id);
    for (const k of Object.keys(db.progress)) if (ids.has(+k.split("-")[1])) delete db.progress[k];
    db.courses = db.courses.filter((x) => x.id !== c.id); save(); toast("Course deleted"); go("admin-courses");
  };
  $("#llist").onclick = async (e) => {
    const b = e.target.closest("button[data-a]"); if (!b) return;
    const lid = +b.closest(".lesson-row").dataset.id, l = ls.find((x) => x.id === lid);
    if (b.dataset.a === "edit") return lessonForm(c, l);
    if (b.dataset.a === "del") {
      if (!(await ask(`Delete lesson "${l.title}"?`))) return;
      db.lessons = db.lessons.filter((x) => x.id !== lid);
      for (const k of Object.keys(db.progress)) if (+k.split("-")[1] === lid) delete db.progress[k];
      save(); toast("Lesson deleted"); return render();
    }
    const i = ls.indexOf(l), j = b.dataset.a === "up" ? i - 1 : i + 1;
    [ls[i], ls[j]] = [ls[j], ls[i]]; ls.forEach((x, k) => (x.pos = k + 1)); save(); render();
  };
}
function lessonForm(c, l) {
  const x = l || { title: "", kind: "video", content: "", code: "", lang: "", duration: 0, files: [] };
  $("#lbox").innerHTML = `<form id="lf" style="margin-top:16px;padding:18px;border:1.5px solid var(--brand2);border-radius:14px;background:var(--card2)">
    <h3>${l ? "Edit lesson" : "New lesson"}</h3>
    <label>Lesson title *</label><input name="title" value="${esc(x.title)}">
    <label>Lesson type</label><div class="tabs-kind">${Object.entries(KIND_LABEL).map(([k, v]) => `<label><input type="radio" name="kind" value="${k}" ${x.kind === k ? "checked" : ""}> ${v}</label>`).join("")}</div>
    <div data-for="video"><label>Video file ${l && l.video ? '<span class="muted small">(leave empty to keep the current video)</span>' : "*"}</label><input type="file" name="video" accept="video/*">
      <p class="small muted">MP4 (H.264) plays on every phone and browser. In this preview, videos stay in this browser only.</p></div>
    <div class="row"><div><label>Duration (minutes)</label><input name="dur" type="number" min="0" step="any" value="${x.duration ? +(x.duration / 60).toFixed(1) : ""}" placeholder="auto for uploaded videos"></div>
      <div><label>Code language</label><input name="lang" value="${esc(x.lang)}" placeholder="e.g. C++, Python, Arduino"></div></div>
    <label>Notes / explanation</label><textarea name="content" rows="4" placeholder="Steps, circuit connections, links…">${esc(x.content)}</textarea>
    <label>Source code <span class="muted small">(shown with a Copy button)</span></label><textarea class="code" name="code" spellcheck="false">${esc(x.code)}</textarea>
    <label>Downloadable files <span class="muted small">(.zip, .ino, .py, PDF…)</span></label><input type="file" name="files" multiple>
    ${(x.files || []).length ? `<p class="small muted" style="margin-top:6px">Attached: ${x.files.map((f) => esc(f.name)).join(", ")}</p>` : ""}
    <div style="display:flex;gap:10px;margin-top:16px"><button class="btn" type="submit">${l ? "Save lesson" : "Add lesson"}</button><button class="btn btn-ghost" type="button" id="lcancel">Cancel</button></div><div id="lmsg"></div></form>`;
  const f = $("#lf");
  const showKind = () => { const k = f.querySelector("input[name=kind]:checked").value; f.querySelectorAll("[data-for]").forEach((el) => el.classList.toggle("hidden", el.dataset.for !== k)); };
  f.querySelectorAll("input[name=kind]").forEach((r) => (r.onchange = showKind)); showKind();
  f.scrollIntoView({ behavior: "smooth", block: "start" });
  $("#lcancel").onclick = () => { $("#lbox").innerHTML = ""; };
  f.video.onchange = () => {
    const file = f.video.files[0]; if (!file) return;
    const v = document.createElement("video"); v.preload = "metadata";
    v.onloadedmetadata = () => { if (isFinite(v.duration)) f.dur.value = +(v.duration / 60).toFixed(1); URL.revokeObjectURL(v.src); };
    v.src = URL.createObjectURL(file);
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    const err = (m) => { $("#lmsg").innerHTML = `<div class="msg error">${esc(m)}</div>`; };
    const title = f.title.value.trim(), kind = f.querySelector("input[name=kind]:checked").value, vid = f.video.files[0];
    if (!title) return err("Lesson title is required.");
    if (kind === "video" && !vid && !(l && l.video)) return err("Please choose a video file.");
    const t = l || { id: db.nextId++, course: c.id, pos: courseLessons(c.id).length + 1, files: [], video: null };
    Object.assign(t, { title, kind, content: f.content.value, code: f.code.value, lang: f.lang.value.trim(), duration: Math.round((+f.dur.value || 0) * 60) });
    if (kind === "video" && vid) { const key = "v" + t.id + "-" + Date.now(); putVideo(key, vid); t.video = key; }
    if (kind !== "video") t.video = null;
    t.files = [...(t.files || []), ...[...f.files.files].map((x) => ({ name: x.name, size: x.size }))];
    if (!l) db.lessons.push(t);
    c.updated = now(); save(); toast(l ? "Lesson saved" : "Lesson added"); render();
  };
}
function adminStudents() {
  const st = students();
  shell("students", `<div class="page-head"><h1>Students (${st.length})</h1><input id="q" type="search" placeholder="Search name or email…" style="width:260px"></div><div id="tbl">${studentsTable(st)}</div>`);
  bindRows();
  $("#q").oninput = (e) => { const t = e.target.value.trim().toLowerCase(); $("#tbl").innerHTML = studentsTable(st.filter((u) => (u.name + u.email).toLowerCase().includes(t))); bindRows(); };
}
function adminStudent(id) {
  const u = db.users.find((x) => x.id === id && x.role === "student");
  if (!u) return go("admin-students");
  const ens = db.enroll.filter((e) => e.u === u.id).map((e) => ({ c: db.courses.find((c) => c.id === e.c), at: e.at })).filter((x) => x.c);
  const acts = Object.entries(db.activity).filter(([k]) => k.startsWith(u.id + "|")).map(([k, v]) => [k.split("|")[1], v]).sort((a, b) => b[0].localeCompare(a[0]));
  const done = Object.entries(db.progress).filter(([k, p]) => k.startsWith(u.id + "-") && p.completed).length;
  shell("students", `<div class="page-head"><h1><a href="#admin-students">Students</a> / ${esc(u.name)}</h1></div>
    <div class="grid grid-stats" style="margin-bottom:22px">
      <div class="stat"><div class="v">${fmtTime(totalTime(u.id))}</div><div class="k">Total time spent</div><span class="ic">⏱</span></div>
      <div class="stat"><div class="v">${ens.length}</div><div class="k">Courses enrolled</div><span class="ic">📚</span></div>
      <div class="stat"><div class="v">${done}</div><div class="k">Lessons completed</div><span class="ic">✅</span></div>
      <div class="stat"><div class="v" style="font-size:1.05rem">${fmtDate(u.last_login, true)}</div><div class="k">Last login · joined ${fmtDate(u.created)}</div></div>
    </div><p class="muted" style="margin:-8px 0 18px">${esc(u.email)}</p>
    <div class="two-col"><section><h2 style="margin-bottom:12px">Course progress</h2>
      ${ens.length ? ens.map(({ c, at }) => { const st = courseStats(u.id, c.id); return `<div class="card" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b><a href="#admin-course-${c.id}">${esc(c.title)}</a></b><span class="small muted">${st.done}/${st.total} lessons · ${fmtTime(st.time)}</span></div>
        <div style="margin:8px 0">${bar(st.pct)}</div><span class="small muted">${st.pct}% complete · enrolled ${fmtDate(at)}</span>
        <div class="table-wrap" style="margin-top:10px;box-shadow:none"><table><thead><tr><th>Lesson</th><th>Status</th><th>Time</th></tr></thead><tbody>
        ${courseLessons(c.id).map((l) => { const p = prog(u.id, l.id); return `<tr><td>${esc(l.title)}</td><td>${p && p.completed ? `<span class="pill ok">✓ ${fmtDate(p.completed_at)}</span>` : p ? '<span class="pill">In progress</span>' : '<span class="muted small">Not started</span>'}</td><td>${p ? fmtTime(p.time) : "—"}</td></tr>`; }).join("")}
        </tbody></table></div></div>`; }).join("") : `<div class="empty">This student hasn't started a course yet.</div>`}
    </section><aside><section class="card"><h2>Daily activity</h2>${acts.length ? `<table style="margin-top:8px"><tbody>${acts.map(([d, s]) => `<tr><td>${esc(d)}</td><td style="text-align:right">${fmtTime(s)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted small">No activity yet.</p>`}</section>
      <section class="card danger-zone" style="margin-top:16px"><h2>Delete student</h2><p class="muted small">Removes the account and all progress.</p><button class="btn btn-danger btn-sm" style="margin-top:10px" id="delU">Delete account</button></section></aside></div>`);
  $("#delU").onclick = async () => {
    if (!(await ask(`Delete ${u.name}'s account and progress?`))) return;
    db.users = db.users.filter((x) => x.id !== u.id); db.enroll = db.enroll.filter((e) => e.u !== u.id);
    for (const k of Object.keys(db.progress)) if (k.startsWith(u.id + "-")) delete db.progress[k];
    for (const k of Object.keys(db.activity)) if (k.startsWith(u.id + "|")) delete db.activity[k];
    if (db.session.student === u.id) db.session.student = null;
    save(); toast("Student deleted"); go("admin-students");
  };
}

// ---------------- router (plain #names only) ----------------
function render() {
  cleanup.forEach((f) => f()); cleanup = [];
  const h = location.hash.slice(1) || "home";
  let m;
  if (h === "home" || h === "courses") home();
  else if (h === "login") authPage("login");
  else if (h === "signup") authPage("signup");
  else if (h === "dashboard") dashboard();
  else if ((m = h.match(/^course-(\d+)$/))) coursePage(+m[1]);
  else if ((m = h.match(/^lesson-(\d+)$/))) lessonPage(+m[1]);
  else if (h.startsWith("admin")) {
    if (!adminUser()) adminLogin();
    else if (h === "admin") adminHome();
    else if (h === "admin-courses") adminCourses();
    else if (h === "admin-new") adminNew();
    else if ((m = h.match(/^admin-course-(\d+)$/))) adminCourse(+m[1]);
    else if (h === "admin-students") adminStudents();
    else if ((m = h.match(/^admin-student-(\d+)$/))) adminStudent(+m[1]);
    else adminHome();
  } else notFound();
  if (!h.startsWith("lesson-") || true) window.scrollTo(0, 0);
}
addEventListener("hashchange", render);
addEventListener("pagehide", () => cleanup.forEach((f) => f()));
render();
}
