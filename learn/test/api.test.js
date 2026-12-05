// End-to-end API tests: run with `npm test`.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createApps, loadConfig } = require("../src/app");

function listen(app) {
  return new Promise((resolve) => {
    const s = app.listen(0, () => resolve({ server: s, base: `http://127.0.0.1:${s.address().port}` }));
  });
}

// Tiny cookie-keeping client.
function client(base) {
  let cookies = {};
  async function call(method, url, body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    const jar = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
    if (jar) headers.cookie = jar;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    const res = await fetch(base + url, { method, headers, body: payload, redirect: "manual" });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      const [k, v] = kv.split("=");
      if (v) cookies[k] = v; else delete cookies[k];
    }
    const type = res.headers.get("content-type") || "";
    const data = type.includes("json") ? await res.json() : await res.text();
    return { status: res.status, data, headers: res.headers };
  }
  return { get: (u, h) => call("GET", u, undefined, h), post: (u, b, h) => call("POST", u, b, h), put: (u, b) => call("PUT", u, b), del: (u) => call("DELETE", u) };
}

test("Dev Inventor: full student + admin flow", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "di-test-"));
  const config = loadConfig({ DATA_DIR: dir, ADMIN_EMAIL: "boss@devinventor.in", ADMIN_PASSWORD: "supersecret1" });
  const { student, db } = createApps(config, { log: () => {} });
  const { server, base } = await listen(student);
  t.after(() => { server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const admin = client(base);
  const s1 = client(base);
  const anon = client(base);

  await t.test("admin panel served and redirects /admin -> /admin/", async () => {
    const r = await anon.get("/admin");
    assert.equal(r.status, 301);
    assert.equal(r.headers.get("location"), "/admin/");
    const p = await anon.get("/admin/");
    assert.equal(p.status, 200);
    assert.match(p.data, /Admin Panel/);
  });

  await t.test("admin login rules", async () => {
    assert.equal((await anon.get("/admin/api/admin/courses")).status, 401);
    assert.equal((await admin.post("/admin/api/admin/login", { email: "boss@devinventor.in", password: "wrong" })).status, 401);
    const ok = await admin.post("/admin/api/admin/login", { email: "boss@devinventor.in", password: "supersecret1" });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.admin.email, "boss@devinventor.in");
  });

  let courseId, videoLessonId, ytLessonId, textLessonId, fileId;
  await t.test("admin creates a course with thumbnail and lessons", async () => {
    const fd = new FormData();
    fd.set("title", "ESP32 IoT Basics");
    fd.set("description", "Learn ESP32");
    fd.set("category", "IoT");
    fd.set("level", "Beginner");
    fd.set("published", "0");
    fd.set("thumbnail", new Blob([Buffer.from("fakepng")], { type: "image/png" }), "thumb.png");
    const r = await admin.post("/admin/api/admin/courses", fd);
    assert.equal(r.status, 201, JSON.stringify(r.data));
    courseId = r.data.course.id;
    assert.ok(r.data.course.thumbnail.endsWith(".png"));

    const bad = new FormData();
    bad.set("title", "No video"); bad.set("kind", "video");
    assert.equal((await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, bad)).status, 400);

    const badType = new FormData();
    badType.set("title", "Exe"); badType.set("kind", "video");
    badType.set("video", new Blob(["x"]), "virus.exe");
    assert.equal((await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, badType)).status, 400);

    const v = new FormData();
    v.set("title", "Intro video"); v.set("kind", "video"); v.set("duration_sec", "120");
    v.set("video", new Blob([Buffer.alloc(5000, 1)], { type: "video/mp4" }), "intro.mp4");
    v.append("files", new Blob(["void setup(){}"]), "blink.ino");
    v.append("files", new Blob(["zipdata"]), "project.zip");
    const lv = await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, v);
    assert.equal(lv.status, 201, JSON.stringify(lv.data));
    videoLessonId = lv.data.lesson.id;
    assert.equal(lv.data.lesson.files.length, 2);
    fileId = lv.data.lesson.files[0].id;

    const y = new FormData();
    y.set("title", "YouTube lesson"); y.set("kind", "youtube"); y.set("video_url", "not a link");
    assert.equal((await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, y)).status, 400);
    y.set("video_url", "https://youtu.be/dQw4w9WgXcQ");
    const ly = await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, y);
    assert.equal(ly.status, 201);
    ytLessonId = ly.data.lesson.id;

    const tx = new FormData();
    tx.set("title", "Source code"); tx.set("kind", "text"); tx.set("code", "print('hi')"); tx.set("code_lang", "Python");
    const lt = await admin.post(`/admin/api/admin/courses/${courseId}/lessons`, tx);
    assert.equal(lt.status, 201);
    textLessonId = lt.data.lesson.id;
  });

  await t.test("draft course is hidden from students", async () => {
    assert.equal((await anon.get("/api/courses")).data.courses.length, 0);
    assert.equal((await anon.get(`/api/courses/${courseId}`)).status, 404);
  });

  await t.test("admin publishes and reorders", async () => {
    const fd = new FormData();
    fd.set("title", "ESP32 IoT Basics"); fd.set("published", "1"); fd.set("level", "Beginner");
    const r = await admin.put(`/admin/api/admin/courses/${courseId}`, fd);
    assert.equal(r.status, 200);
    assert.equal(r.data.course.published, 1);
    assert.ok(r.data.course.thumbnail, "thumbnail kept when not re-uploaded");
    const order = [textLessonId, videoLessonId, ytLessonId];
    assert.equal((await admin.post(`/admin/api/admin/courses/${courseId}/reorder`, { order })).status, 200);
    const c = await admin.get(`/admin/api/admin/courses/${courseId}`);
    assert.deepEqual(c.data.lessons.map((l) => l.id), order);
  });

  await t.test("signup validation and login", async () => {
    assert.equal((await s1.post("/api/signup", { name: "R", email: "x@y.z", password: "123456" })).status, 400);
    assert.equal((await s1.post("/api/signup", { name: "Ravi Kumar", email: "bad", password: "123456" })).status, 400);
    assert.equal((await s1.post("/api/signup", { name: "Ravi Kumar", email: "ravi@x.com", password: "123" })).status, 400);
    const r = await s1.post("/api/signup", { name: "Ravi Kumar", email: "Ravi@X.com", password: "123456" });
    assert.equal(r.status, 201);
    assert.equal((await anon.post("/api/signup", { name: "Ravi Again", email: "ravi@x.com", password: "123456" })).status, 409);
    assert.equal((await s1.get("/api/me")).data.user.name, "Ravi Kumar");
    await s1.post("/api/logout");
    assert.equal((await s1.get("/api/me")).data.user, null);
    assert.equal((await s1.post("/api/login", { email: "ravi@x.com", password: "nope00" })).status, 401);
    assert.equal((await s1.post("/api/login", { email: "RAVI@x.com", password: "123456" })).status, 200);
  });

  await t.test("student session is not an admin session", async () => {
    assert.equal((await s1.get("/admin/api/admin/stats")).status, 401);
    assert.equal((await s1.post("/admin/api/admin/login", { email: "ravi@x.com", password: "123456" })).status, 401);
  });

  await t.test("cross-site POST is blocked", async () => {
    const r = await s1.post("/api/login", { email: "ravi@x.com", password: "123456" }, { origin: "https://evil.example" });
    assert.equal(r.status, 403);
  });

  await t.test("lessons and media need login", async () => {
    assert.equal((await anon.get(`/api/lessons/${videoLessonId}`)).status, 401);
    assert.equal((await anon.get(`/media/video/${videoLessonId}`)).status, 401);
    assert.equal((await anon.get(`/media/file/${fileId}`)).status, 401);
    const thumb = (await admin.get(`/admin/api/admin/courses/${courseId}`)).data.course.thumbnail;
    assert.equal((await anon.get(`/media/thumb/${thumb}`)).status, 200);
  });

  await t.test("student watches, video streams with range, downloads file", async () => {
    const l = await s1.get(`/api/lessons/${videoLessonId}`);
    assert.equal(l.status, 200);
    assert.equal(l.data.lesson.video_src, `/media/video/${videoLessonId}`);
    assert.equal(l.data.lesson.files.length, 2);
    assert.equal(l.data.prev_id, textLessonId);
    assert.equal(l.data.next_id, ytLessonId);
    const v = await s1.get(l.data.lesson.video_src, { range: "bytes=0-99" });
    assert.equal(v.status, 206);
    assert.equal(v.headers.get("content-range"), "bytes 0-99/5000");
    const f = await s1.get(`/media/file/${fileId}`);
    assert.equal(f.status, 200);
    assert.equal(f.data, "void setup(){}");
    assert.match(f.headers.get("content-disposition"), /blink\.ino/);
    const yt = await s1.get(`/api/lessons/${ytLessonId}`);
    assert.equal(yt.data.lesson.video_url, "https://youtu.be/dQw4w9WgXcQ");
    const tx = await s1.get(`/api/lessons/${textLessonId}`);
    assert.equal(tx.data.lesson.code, "print('hi')");
  });

  await t.test("time spent is tracked and cannot be faked", async () => {
    const a = await s1.post(`/api/lessons/${videoLessonId}/heartbeat`, { seconds: 10, position: 42 });
    assert.equal(a.status, 200);
    assert.ok(a.data.added <= 10 && a.data.added >= 0);
    // A second heartbeat right away cannot add a big amount.
    const b = await s1.post(`/api/lessons/${videoLessonId}/heartbeat`, { seconds: 5000, position: 50 });
    assert.ok(b.data.added <= 3, `added ${b.data.added}`);
    const l = await s1.get(`/api/lessons/${videoLessonId}`);
    assert.equal(l.data.progress.position_sec, 50);
    assert.ok(l.data.progress.time_spent >= 10);
  });

  await t.test("completion updates progress and dashboard", async () => {
    let r = await s1.post(`/api/lessons/${videoLessonId}/complete`, {});
    assert.equal(r.data.course_progress, 33);
    r = await s1.post(`/api/lessons/${textLessonId}/complete`, { completed: true });
    assert.equal(r.data.course_progress, 67);
    r = await s1.post(`/api/lessons/${textLessonId}/complete`, { completed: false });
    assert.equal(r.data.course_progress, 33);
    const d = await s1.get("/api/dashboard");
    assert.equal(d.status, 200);
    assert.equal(d.data.user.name, "Ravi Kumar");
    assert.equal(d.data.stats.courses_enrolled, 1);
    assert.equal(d.data.stats.lessons_completed, 1);
    assert.ok(d.data.stats.total_time >= 10);
    assert.equal(d.data.stats.today_time, d.data.stats.total_time);
    assert.equal(d.data.week.length, 7);
    assert.equal(d.data.courses[0].progress, 33);
    assert.equal(d.data.courses[0].next_lesson.id, textLessonId);
    assert.equal(d.data.continue.id, textLessonId);
    const list = await s1.get("/api/courses");
    assert.equal(list.data.courses[0].progress, 33);
    assert.equal(list.data.courses[0].enrolled, true);
    const cd = await s1.get(`/api/courses/${courseId}`);
    assert.equal(cd.data.completed_count, 1);
    assert.equal(cd.data.next_lesson_id, textLessonId);
  });

  await t.test("admin sees students with progress and time", async () => {
    const stats = await admin.get("/admin/api/admin/stats");
    assert.equal(stats.data.stats.students, 1);
    assert.ok(stats.data.stats.total_time >= 10);
    const users = await admin.get("/admin/api/admin/users");
    const ravi = users.data.users.find((u) => u.email === "ravi@x.com");
    assert.equal(ravi.progress, 33);
    assert.equal(ravi.lessons_completed, 1);
    assert.ok(ravi.total_time >= 10);
    assert.equal(ravi.password_hash, undefined);
    const detail = await admin.get(`/admin/api/admin/users/${ravi.id}`);
    assert.equal(detail.data.courses[0].progress, 33);
    assert.ok(detail.data.total_time >= 10);
    assert.equal(detail.data.user.password_hash, undefined);
    const course = await admin.get(`/admin/api/admin/courses/${courseId}`);
    assert.equal(course.data.students[0].progress, 33);
  });

  await t.test("admin edits lesson: switch to youtube removes old video file", async () => {
    const before = fs.readdirSync(path.join(dir, "uploads", "videos")).length;
    const fd = new FormData();
    fd.set("title", "Intro (YouTube now)"); fd.set("kind", "youtube"); fd.set("video_url", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    const r = await admin.put(`/admin/api/admin/lessons/${videoLessonId}`, fd);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.lesson.video_file, null);
    await new Promise((res) => setTimeout(res, 50));
    assert.equal(fs.readdirSync(path.join(dir, "uploads", "videos")).length, before - 1);
    assert.equal((await admin.del(`/admin/api/admin/files/${fileId}`)).status, 200);
  });

  await t.test("admin changes password", async () => {
    assert.equal((await admin.post("/admin/api/admin/password", { current: "bad", next: "newpassword1" })).status, 400);
    assert.equal((await admin.post("/admin/api/admin/password", { current: "supersecret1", next: "newpassword1" })).status, 200);
    const other = client(base);
    assert.equal((await other.post("/admin/api/admin/login", { email: "boss@devinventor.in", password: "newpassword1" })).status, 200);
  });

  await t.test("delete course removes everything", async () => {
    assert.equal((await admin.del(`/admin/api/admin/courses/${courseId}`)).status, 200);
    assert.equal((await s1.get(`/api/courses/${courseId}`)).status, 404);
    const d = await s1.get("/api/dashboard");
    assert.equal(d.data.courses.length, 0);
    await new Promise((res) => setTimeout(res, 50));
    assert.equal(fs.readdirSync(path.join(dir, "uploads", "files")).length, 0);
    assert.equal(fs.readdirSync(path.join(dir, "uploads", "thumbs")).length, 0);
  });

  await t.test("admin deletes a student", async () => {
    const users = (await admin.get("/admin/api/admin/users")).data.users;
    const ravi = users.find((u) => u.email === "ravi@x.com");
    assert.equal((await admin.del(`/admin/api/admin/users/${ravi.id}`)).status, 200);
    assert.equal((await s1.get("/api/me")).data.user, null);
  });
});

test("separate admin website on its own port", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "di-test2-"));
  const config = loadConfig({ DATA_DIR: dir, ADMIN_PORT: "1", ADMIN_EMAIL: "a@b.co", ADMIN_PASSWORD: "password123" });
  const { student, admin, db } = createApps(config, { log: () => {} });
  const s = await listen(student);
  const a = await listen(admin);
  t.after(() => { s.server.close(); a.server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const ac = client(a.base);
  assert.equal((await ac.get("/")).status, 200);
  assert.equal((await ac.post("/api/admin/login", { email: "a@b.co", password: "password123" })).status, 200);
  assert.equal((await ac.get("/api/admin/stats")).status, 200);
  assert.equal((await ac.get("/assets/style.css")).status, 200);
  assert.equal((await client(s.base).get("/admin/")).status, 404, "admin is not on the student site");
});

test("first run without ADMIN_PASSWORD writes a random password file", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "di-test3-"));
  const { db } = createApps(loadConfig({ DATA_DIR: dir }), { log: () => {} });
  const txt = fs.readFileSync(path.join(dir, "admin-login.txt"), "utf8");
  assert.match(txt, /Email: 2465devendra@gmail\.com/);
  assert.match(txt, /Password: \S{8,}/);
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("only the one owner email can ever use the admin panel", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "di-test4-"));
  const { openDb } = require("../src/db");
  const { hashPassword } = require("../src/auth");
  // Someone registered the owner's email as a student before the owner set up the site,
  // and another account was given the admin role directly in the database.
  const pre = openDb(dir);
  pre.prepare("INSERT INTO users (name, email, password_hash, role) VALUES ('Attacker', '2465devendra@gmail.com', ?, 'student')").run(hashPassword("attackerpw"));
  pre.prepare("INSERT INTO users (name, email, password_hash, role) VALUES ('Other', 'other@x.com', ?, 'admin')").run(hashPassword("otherpw1"));
  pre.close();

  const config = loadConfig({ DATA_DIR: dir, ADMIN_PASSWORD: "ownerpass99" });
  assert.equal(config.adminEmail, "2465devendra@gmail.com");
  const { student, db } = createApps(config, { log: () => {} });
  const { server, base } = await listen(student);
  t.after(() => { server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const c = client(base);
  // the old attacker password no longer works, the owner's does
  assert.equal((await c.post("/admin/api/admin/login", { email: "2465devendra@gmail.com", password: "attackerpw" })).status, 401);
  assert.equal((await c.post("/api/login", { email: "2465devendra@gmail.com", password: "attackerpw" })).status, 401);
  // the other "admin" was demoted and cannot log in to the panel
  assert.equal(db.prepare("SELECT role FROM users WHERE email = 'other@x.com'").get().role, "student");
  assert.equal((await c.post("/admin/api/admin/login", { email: "other@x.com", password: "otherpw1" })).status, 401);
  // nobody can sign up with the owner email
  const su = await c.post("/api/signup", { name: "Fake Owner", email: "2465Devendra@gmail.com", password: "123456" });
  assert.equal(su.status, 409);
  // even an admin-role account with a different email is refused by every admin page
  db.prepare("UPDATE users SET role = 'admin' WHERE email = 'other@x.com'").run();
  assert.equal((await c.post("/admin/api/admin/login", { email: "other@x.com", password: "otherpw1" })).status, 401);
  // the owner logs in fine
  const ok = await c.post("/admin/api/admin/login", { email: "2465devendra@gmail.com", password: "ownerpass99" });
  assert.equal(ok.status, 200);
  assert.equal((await c.get("/admin/api/admin/stats")).status, 200);
});

test("Google Drive and YouTube video links are recognised", () => {
  const { youtubeId, driveId } = require("../src/admin-api");
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  assert.equal(driveId(`https://drive.google.com/file/d/${id}/view?usp=sharing`), id);
  assert.equal(driveId(`https://drive.google.com/open?id=${id}`), id);
  assert.equal(driveId(`https://drive.google.com/uc?export=download&id=${id}`), id);
  assert.equal(driveId("https://drive.google.com/drive/folders/"), null);
  assert.equal(driveId("https://example.com/file/d/" + id), null);
  assert.equal(youtubeId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});
