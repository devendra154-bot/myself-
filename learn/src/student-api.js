// API used by the student website: sign up, log in, courses, lessons, progress, time spent.
const express = require("express");
const { hashPassword, verifyPassword } = require("./auth");
const { tx } = require("./db");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function dayKey(timeZone) {
  // YYYY-MM-DD in the platform's time zone
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function lastDays(timeZone, n) {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(fmt.format(new Date(Date.now() - i * 86400000)));
  return out;
}

function publicLesson(l) {
  return { id: l.id, title: l.title, kind: l.kind, duration_sec: l.duration_sec, position: l.position, has_code: !!(l.code || l.file_count) };
}

function studentApi({ db, auth, config }) {
  const r = express.Router();
  r.use(express.json({ limit: "100kb" }));

  const q = {
    userByEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
    insertUser: db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student')"),
    touchLogin: db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?"),
    publishedCourses: db.prepare(`
      SELECT c.id, c.title, c.description, c.category, c.level, c.thumbnail, c.updated_at,
             COUNT(l.id) AS lesson_count, COALESCE(SUM(l.duration_sec), 0) AS total_duration
      FROM courses c LEFT JOIN lessons l ON l.course_id = c.id
      WHERE c.published = 1 GROUP BY c.id ORDER BY c.created_at DESC, c.id DESC`),
    course: db.prepare("SELECT * FROM courses WHERE id = ? AND published = 1"),
    lessonsOf: db.prepare(`
      SELECT l.*, (SELECT COUNT(*) FROM lesson_files f WHERE f.lesson_id = l.id) AS file_count
      FROM lessons l WHERE l.course_id = ? ORDER BY l.position, l.id`),
    lesson: db.prepare(`
      SELECT l.* FROM lessons l JOIN courses c ON c.id = l.course_id
      WHERE l.id = ? AND c.published = 1`),
    filesOf: db.prepare("SELECT id, original_name, size FROM lesson_files WHERE lesson_id = ? ORDER BY id"),
    enrolled: db.prepare("SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?"),
    enroll: db.prepare("INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)"),
    progressForCourse: db.prepare(`
      SELECT p.lesson_id, p.completed, p.time_spent, p.position_sec
      FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
      WHERE p.user_id = ? AND l.course_id = ?`),
    progress: db.prepare("SELECT * FROM lesson_progress WHERE user_id = ? AND lesson_id = ?"),
    ensureProgress: db.prepare("INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)"),
    addTime: db.prepare(`
      UPDATE lesson_progress SET time_spent = time_spent + ?, position_sec = ?, last_beat = ?, updated_at = datetime('now')
      WHERE user_id = ? AND lesson_id = ?`),
    addActivity: db.prepare(`
      INSERT INTO activity (user_id, day, seconds) VALUES (?, ?, ?)
      ON CONFLICT (user_id, day) DO UPDATE SET seconds = seconds + excluded.seconds`),
    setCompleted: db.prepare(`
      UPDATE lesson_progress SET completed = ?, completed_at = CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END,
             updated_at = datetime('now') WHERE user_id = ? AND lesson_id = ?`),
    myCourses: db.prepare(`
      SELECT c.id, c.title, c.thumbnail, c.category, c.level, e.enrolled_at,
             (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
             (SELECT COUNT(*) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
               WHERE p.user_id = e.user_id AND l.course_id = c.id AND p.completed = 1) AS completed_count,
             (SELECT COALESCE(SUM(p.time_spent), 0) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
               WHERE p.user_id = e.user_id AND l.course_id = c.id) AS time_spent,
             (SELECT MAX(p.updated_at) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
               WHERE p.user_id = e.user_id AND l.course_id = c.id) AS last_active
      FROM enrollments e JOIN courses c ON c.id = e.course_id
      WHERE e.user_id = ? AND c.published = 1
      ORDER BY COALESCE(last_active, e.enrolled_at) DESC`),
    nextLesson: db.prepare(`
      SELECT l.id, l.title FROM lessons l
      LEFT JOIN lesson_progress p ON p.lesson_id = l.id AND p.user_id = ?
      WHERE l.course_id = ? AND COALESCE(p.completed, 0) = 0
      ORDER BY l.position, l.id LIMIT 1`),
    totalTime: db.prepare("SELECT COALESCE(SUM(seconds), 0) AS s FROM activity WHERE user_id = ?"),
    completedLessons: db.prepare("SELECT COUNT(*) AS n FROM lesson_progress WHERE user_id = ? AND completed = 1"),
    activityDays: db.prepare("SELECT day, seconds FROM activity WHERE user_id = ? AND day >= ? ORDER BY day"),
    recentLesson: db.prepare(`
      SELECT l.id, l.title, c.id AS course_id, c.title AS course_title
      FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id JOIN courses c ON c.id = l.course_id
      WHERE p.user_id = ? AND c.published = 1 ORDER BY p.updated_at DESC LIMIT 1`),
  };

  // ---------- accounts ----------
  r.post("/signup", (req, res) => {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (name.length < 2 || name.length > 80) return res.status(400).json({ error: "Please enter your full name." });
    if (!EMAIL_RE.test(email) || email.length > 160) return res.status(400).json({ error: "Please enter a valid email address." });
    if (password.length < 6 || password.length > 200) return res.status(400).json({ error: "Password must be at least 6 characters." });
    if (email === config.adminEmail) return res.status(409).json({ error: "This email is reserved. Please use a different email." });
    if (q.userByEmail.get(email)) return res.status(409).json({ error: "An account with this email already exists. Please log in." });
    const info = q.insertUser.run(name, email, hashPassword(password));
    const id = Number(info.lastInsertRowid);
    q.touchLogin.run(id);
    auth.startSession(res, id, "student");
    res.status(201).json({ user: { id, name, email } });
  });

  r.post("/login", (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = q.userByEmail.get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "Wrong email or password." });
    }
    q.touchLogin.run(user.id);
    auth.startSession(res, user.id, "student");
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  });

  r.post("/logout", (req, res) => {
    auth.endSession(req, res, "student");
    res.json({ ok: true });
  });

  r.get("/me", (req, res) => {
    const u = auth.currentUser(req, "student");
    res.json({ user: u ? { id: u.id, name: u.name, email: u.email } : null });
  });

  r.get("/site", (req, res) => {
    res.json({ name: "Dev Inventor", adminUrl: config.adminUrl, studentUrl: config.studentUrl });
  });

  // ---------- courses ----------
  r.get("/courses", (req, res) => {
    const user = auth.currentUser(req, "student");
    const courses = q.publishedCourses.all();
    if (user) {
      const mine = new Map(q.myCourses.all(user.id).map((c) => [c.id, c]));
      for (const c of courses) {
        const m = mine.get(c.id);
        c.enrolled = !!m;
        c.completed_count = m ? m.completed_count : 0;
        c.progress = m && m.lesson_count ? Math.round((m.completed_count / m.lesson_count) * 100) : 0;
      }
    }
    res.json({ courses });
  });

  r.get("/courses/:id", (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) return res.status(404).json({ error: "Course not found." });
    const lessons = q.lessonsOf.all(course.id);
    const user = auth.currentUser(req, "student");
    const out = {
      course: { id: course.id, title: course.title, description: course.description, category: course.category, level: course.level, thumbnail: course.thumbnail },
      lessons: lessons.map(publicLesson),
      enrolled: false,
      progress: 0,
    };
    if (user) {
      out.enrolled = !!q.enrolled.get(user.id, course.id);
      const prog = new Map(q.progressForCourse.all(user.id, course.id).map((p) => [p.lesson_id, p]));
      let done = 0, time = 0;
      for (const l of out.lessons) {
        const p = prog.get(l.id);
        l.completed = !!(p && p.completed);
        l.time_spent = p ? p.time_spent : 0;
        if (l.completed) done++;
        time += l.time_spent;
      }
      out.completed_count = done;
      out.time_spent = time;
      out.progress = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
      const next = q.nextLesson.get(user.id, course.id);
      out.next_lesson_id = next ? next.id : (lessons[0] && lessons[0].id) || null;
    }
    res.json(out);
  });

  r.post("/courses/:id/enroll", auth.requireStudent, (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) return res.status(404).json({ error: "Course not found." });
    q.enroll.run(req.user.id, course.id);
    res.json({ ok: true });
  });

  // ---------- lessons ----------
  r.get("/lessons/:id", auth.requireStudent, (req, res) => {
    const lesson = q.lesson.get(Number(req.params.id));
    if (!lesson) return res.status(404).json({ error: "Lesson not found." });
    const course = q.course.get(lesson.course_id);
    q.enroll.run(req.user.id, course.id); // opening a lesson enrolls you
    q.ensureProgress.run(req.user.id, lesson.id);
    const all = q.lessonsOf.all(course.id);
    const idx = all.findIndex((l) => l.id === lesson.id);
    const prog = new Map(q.progressForCourse.all(req.user.id, course.id).map((p) => [p.lesson_id, p]));
    const mine = prog.get(lesson.id) || { completed: 0, time_spent: 0, position_sec: 0 };
    const done = all.filter((l) => prog.get(l.id) && prog.get(l.id).completed).length;
    res.json({
      course: { id: course.id, title: course.title },
      lesson: {
        id: lesson.id,
        title: lesson.title,
        kind: lesson.kind,
        video_src: lesson.kind === "video" && lesson.video_file ? `/media/video/${lesson.id}` : null,
        video_url: lesson.kind === "youtube" ? lesson.video_url : null,
        content: lesson.content,
        code: lesson.code,
        code_lang: lesson.code_lang,
        duration_sec: lesson.duration_sec,
        files: q.filesOf.all(lesson.id).map((f) => ({ ...f, url: `/media/file/${f.id}` })),
      },
      progress: { completed: !!mine.completed, time_spent: mine.time_spent, position_sec: mine.position_sec },
      outline: all.map((l) => ({ id: l.id, title: l.title, kind: l.kind, completed: !!(prog.get(l.id) && prog.get(l.id).completed) })),
      prev_id: idx > 0 ? all[idx - 1].id : null,
      next_id: idx >= 0 && idx < all.length - 1 ? all[idx + 1].id : null,
      course_progress: all.length ? Math.round((done / all.length) * 100) : 0,
    });
  });

  // Called every ~15 s while the lesson page is open and visible.
  r.post("/lessons/:id/heartbeat", auth.requireStudent, (req, res) => {
    const lesson = q.lesson.get(Number(req.params.id));
    if (!lesson) return res.status(404).json({ error: "Lesson not found." });
    const asked = Math.max(0, Math.floor(Number(req.body.seconds) || 0));
    const position = Math.max(0, Math.floor(Number(req.body.position) || 0));
    q.ensureProgress.run(req.user.id, lesson.id);
    const p = q.progress.get(req.user.id, lesson.id);
    const now = Date.now();
    // Never count more time than really passed since the last heartbeat (stops fake time).
    const elapsed = p.last_beat ? Math.ceil((now - p.last_beat) / 1000) + 2 : 30;
    const add = Math.min(asked, 30, Math.max(0, elapsed));
    tx(db, () => {
      q.addTime.run(add, position, now, req.user.id, lesson.id);
      if (add > 0) q.addActivity.run(req.user.id, dayKey(config.timeZone), add);
    });
    res.json({ ok: true, added: add, time_spent: p.time_spent + add });
  });

  r.post("/lessons/:id/complete", auth.requireStudent, (req, res) => {
    const lesson = q.lesson.get(Number(req.params.id));
    if (!lesson) return res.status(404).json({ error: "Lesson not found." });
    const completed = req.body.completed === false ? 0 : 1;
    q.enroll.run(req.user.id, lesson.course_id);
    q.ensureProgress.run(req.user.id, lesson.id);
    q.setCompleted.run(completed, completed, req.user.id, lesson.id);
    const all = q.lessonsOf.all(lesson.course_id);
    const prog = q.progressForCourse.all(req.user.id, lesson.course_id);
    const done = prog.filter((p) => p.completed).length;
    res.json({ ok: true, completed: !!completed, course_progress: all.length ? Math.round((done / all.length) * 100) : 0 });
  });

  // ---------- dashboard ----------
  r.get("/dashboard", auth.requireStudent, (req, res) => {
    const u = req.user;
    const courses = q.myCourses.all(u.id).map((c) => {
      const next = q.nextLesson.get(u.id, c.id);
      return {
        ...c,
        progress: c.lesson_count ? Math.round((c.completed_count / c.lesson_count) * 100) : 0,
        next_lesson: next || null,
      };
    });
    const days = lastDays(config.timeZone, 7);
    const act = new Map(q.activityDays.all(u.id, days[0]).map((a) => [a.day, a.seconds]));
    const week = days.map((d) => ({ day: d, seconds: act.get(d) || 0 }));
    res.json({
      user: { id: u.id, name: u.name, email: u.email, member_since: u.created_at, last_login: u.last_login },
      stats: {
        total_time: q.totalTime.get(u.id).s,
        week_time: week.reduce((s, d) => s + d.seconds, 0),
        today_time: week[week.length - 1].seconds,
        courses_enrolled: courses.length,
        courses_completed: courses.filter((c) => c.lesson_count > 0 && c.completed_count >= c.lesson_count).length,
        lessons_completed: q.completedLessons.get(u.id).n,
      },
      week,
      courses,
      // Next unfinished lesson of the most recently used course, else the last lesson opened.
      continue: (courses.find((c) => c.next_lesson) || {}).next_lesson || q.recentLesson.get(u.id) || null,
    });
  });

  return r;
}

module.exports = { studentApi, dayKey };
