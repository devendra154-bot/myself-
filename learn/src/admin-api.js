// API used by the admin control panel: courses, lessons, uploads, students and their progress.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const express = require("express");
const multer = require("multer");
const { hashPassword, verifyPassword } = require("./auth");
const { tx } = require("./db");

const VIDEO_EXT = new Set([".mp4", ".webm", ".mov", ".m4v", ".mkv", ".ogg", ".ogv"]);
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

function adminApi({ db, auth, config }) {
  const r = express.Router();
  const dirs = {
    videos: path.join(config.uploadDir, "videos"),
    files: path.join(config.uploadDir, "files"),
    thumbs: path.join(config.uploadDir, "thumbs"),
  };
  for (const d of Object.values(dirs)) fs.mkdirSync(d, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, file.fieldname === "video" ? dirs.videos : file.fieldname === "thumbnail" ? dirs.thumbs : dirs.files);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 10);
      cb(null, crypto.randomBytes(12).toString("hex") + ext);
    },
  });
  const upload = multer({
    storage,
    limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 30 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (file.fieldname === "video" && !VIDEO_EXT.has(ext)) return cb(new Error("Video must be MP4, WebM, MOV, M4V, MKV or OGG."));
      if (file.fieldname === "thumbnail" && !IMAGE_EXT.has(ext)) return cb(new Error("Thumbnail must be JPG, PNG, WebP or GIF."));
      cb(null, true);
    },
  });
  // Wrap multer so its errors come back as JSON and auth runs before anything is written to disk.
  const withUpload = (fields) => (req, res, next) => {
    upload.fields(fields)(req, res, (err) => {
      if (!err) return next();
      cleanupRequestFiles(req);
      const msg = err.code === "LIMIT_FILE_SIZE" ? `File is too large (max ${config.maxUploadMb} MB).` : err.message;
      res.status(400).json({ error: msg });
    });
  };
  function cleanupRequestFiles(req) {
    for (const list of Object.values(req.files || {})) for (const f of list) fs.rm(f.path, { force: true }, () => {});
  }
  const removeFile = (dir, name) => { if (name) fs.rm(path.join(dir, path.basename(name)), { force: true }, () => {}); };

  const q = {
    userByEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
    userById: db.prepare("SELECT * FROM users WHERE id = ?"),
    touchLogin: db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?"),
    setPassword: db.prepare("UPDATE users SET password_hash = ? WHERE id = ?"),
    stats: db.prepare(`SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
        (SELECT COUNT(*) FROM courses) AS courses,
        (SELECT COUNT(*) FROM courses WHERE published = 1) AS published_courses,
        (SELECT COUNT(*) FROM lessons) AS lessons,
        (SELECT COUNT(*) FROM enrollments) AS enrollments,
        (SELECT COALESCE(SUM(seconds), 0) FROM activity) AS total_time,
        (SELECT COUNT(*) FROM lesson_progress WHERE completed = 1) AS lessons_completed,
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND last_login >= datetime('now', '-7 days')) AS active_week`),
    courses: db.prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrolled_count
      FROM courses c ORDER BY c.created_at DESC, c.id DESC`),
    course: db.prepare("SELECT * FROM courses WHERE id = ?"),
    insertCourse: db.prepare("INSERT INTO courses (title, description, category, level, thumbnail, published) VALUES (?, ?, ?, ?, ?, ?)"),
    updateCourse: db.prepare(`UPDATE courses SET title = ?, description = ?, category = ?, level = ?, thumbnail = ?, published = ?,
      updated_at = datetime('now') WHERE id = ?`),
    deleteCourse: db.prepare("DELETE FROM courses WHERE id = ?"),
    lessonsOf: db.prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY position, id"),
    lesson: db.prepare("SELECT * FROM lessons WHERE id = ?"),
    maxPos: db.prepare("SELECT COALESCE(MAX(position), 0) AS p FROM lessons WHERE course_id = ?"),
    insertLesson: db.prepare(`INSERT INTO lessons (course_id, title, kind, video_file, video_url, content, code, code_lang, duration_sec, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    updateLesson: db.prepare(`UPDATE lessons SET title = ?, kind = ?, video_file = ?, video_url = ?, content = ?, code = ?, code_lang = ?,
      duration_sec = ? WHERE id = ?`),
    setPos: db.prepare("UPDATE lessons SET position = ? WHERE id = ? AND course_id = ?"),
    deleteLesson: db.prepare("DELETE FROM lessons WHERE id = ?"),
    touchCourse: db.prepare("UPDATE courses SET updated_at = datetime('now') WHERE id = ?"),
    filesOf: db.prepare("SELECT * FROM lesson_files WHERE lesson_id = ? ORDER BY id"),
    filesOfCourse: db.prepare("SELECT f.stored_name FROM lesson_files f JOIN lessons l ON l.id = f.lesson_id WHERE l.course_id = ?"),
    file: db.prepare("SELECT * FROM lesson_files WHERE id = ?"),
    insertFile: db.prepare("INSERT INTO lesson_files (lesson_id, original_name, stored_name, size) VALUES (?, ?, ?, ?)"),
    deleteFile: db.prepare("DELETE FROM lesson_files WHERE id = ?"),
    users: db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.created_at, u.last_login,
        (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id) AS courses_enrolled,
        (SELECT COUNT(*) FROM lesson_progress p WHERE p.user_id = u.id AND p.completed = 1) AS lessons_completed,
        (SELECT COALESCE(SUM(seconds), 0) FROM activity a WHERE a.user_id = u.id) AS total_time,
        (SELECT COUNT(*) FROM lessons l JOIN enrollments e ON e.course_id = l.course_id WHERE e.user_id = u.id) AS lessons_total
      FROM users u ORDER BY u.created_at DESC, u.id DESC`),
    userCourses: db.prepare(`
      SELECT c.id, c.title, e.enrolled_at,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
        (SELECT COUNT(*) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
           WHERE p.user_id = e.user_id AND l.course_id = c.id AND p.completed = 1) AS completed_count,
        (SELECT COALESCE(SUM(p.time_spent), 0) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
           WHERE p.user_id = e.user_id AND l.course_id = c.id) AS time_spent,
        (SELECT MAX(p.updated_at) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
           WHERE p.user_id = e.user_id AND l.course_id = c.id) AS last_active
      FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? ORDER BY e.enrolled_at DESC`),
    userLessons: db.prepare(`
      SELECT l.id, l.title, l.course_id, p.completed, p.completed_at, p.time_spent, p.updated_at
      FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ? ORDER BY l.course_id, l.position, l.id`),
    userActivity: db.prepare("SELECT day, seconds FROM activity WHERE user_id = ? ORDER BY day DESC LIMIT 30"),
    deleteUser: db.prepare("DELETE FROM users WHERE id = ? AND role != 'admin'"),
    courseStudents: db.prepare(`
      SELECT u.id, u.name, u.email, e.enrolled_at,
        (SELECT COUNT(*) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
           WHERE p.user_id = u.id AND l.course_id = e.course_id AND p.completed = 1) AS completed_count,
        (SELECT COALESCE(SUM(p.time_spent), 0) FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id
           WHERE p.user_id = u.id AND l.course_id = e.course_id) AS time_spent
      FROM enrollments e JOIN users u ON u.id = e.user_id WHERE e.course_id = ? ORDER BY e.enrolled_at DESC`),
  };

  // ---------- admin login (separate cookie from students) ----------
  r.post("/login", express.json(), (req, res) => {
    const email = String((req.body && req.body.email) || "").trim().toLowerCase();
    const password = String((req.body && req.body.password) || "");
    const user = q.userByEmail.get(email);
    if (email !== config.adminEmail || !user || user.role !== "admin" || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "Wrong admin email or password." });
    }
    q.touchLogin.run(user.id);
    auth.startSession(res, user.id, "admin");
    res.json({ admin: { id: user.id, name: user.name, email: user.email } });
  });
  r.post("/logout", (req, res) => { auth.endSession(req, res, "admin"); res.json({ ok: true }); });
  r.get("/me", (req, res) => {
    const a = auth.currentUser(req, "admin");
    res.json({ admin: a ? { id: a.id, name: a.name, email: a.email } : null, studentUrl: config.studentUrl });
  });

  // Everything below needs an admin session.
  r.use(auth.requireAdmin);

  r.post("/password", express.json(), (req, res) => {
    const me = q.userById.get(req.admin.id);
    const { current, next } = req.body || {};
    if (!verifyPassword(String(current || ""), me.password_hash)) return res.status(400).json({ error: "Current password is wrong." });
    if (String(next || "").length < 8) return res.status(400).json({ error: "New password must be at least 8 characters." });
    q.setPassword.run(hashPassword(String(next)), me.id);
    res.json({ ok: true });
  });

  r.get("/stats", (req, res) => {
    const recent = q.users.all().filter((u) => u.role === "student").slice(0, 5);
    res.json({ stats: q.stats.get(), recent_students: recent });
  });

  // ---------- courses ----------
  function readCourse(body) {
    const title = String(body.title || "").trim();
    if (!title) throw new Error("Course title is required.");
    return {
      title: title.slice(0, 200),
      description: String(body.description || "").slice(0, 20000),
      category: String(body.category || "").trim().slice(0, 80),
      level: ["Beginner", "Intermediate", "Advanced"].includes(body.level) ? body.level : "Beginner",
      published: body.published === "1" || body.published === "true" || body.published === true || body.published === "on" ? 1 : 0,
    };
  }

  r.get("/courses", (req, res) => res.json({ courses: q.courses.all() }));

  r.get("/courses/:id", (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) return res.status(404).json({ error: "Course not found." });
    const lessons = q.lessonsOf.all(course.id).map((l) => ({ ...l, files: q.filesOf.all(l.id) }));
    const students = q.courseStudents.all(course.id).map((s) => ({
      ...s, progress: lessons.length ? Math.round((s.completed_count / lessons.length) * 100) : 0,
    }));
    res.json({ course, lessons, students });
  });

  r.post("/courses", withUpload([{ name: "thumbnail", maxCount: 1 }]), (req, res) => {
    let c;
    try { c = readCourse(req.body); } catch (e) { cleanupRequestFiles(req); return res.status(400).json({ error: e.message }); }
    const thumb = req.files && req.files.thumbnail ? req.files.thumbnail[0].filename : null;
    const info = q.insertCourse.run(c.title, c.description, c.category, c.level, thumb, c.published);
    res.status(201).json({ course: q.course.get(Number(info.lastInsertRowid)) });
  });

  r.put("/courses/:id", withUpload([{ name: "thumbnail", maxCount: 1 }]), (req, res) => {
    const old = q.course.get(Number(req.params.id));
    if (!old) { cleanupRequestFiles(req); return res.status(404).json({ error: "Course not found." }); }
    let c;
    try { c = readCourse(req.body); } catch (e) { cleanupRequestFiles(req); return res.status(400).json({ error: e.message }); }
    let thumb = old.thumbnail;
    if (req.files && req.files.thumbnail) { removeFile(dirs.thumbs, old.thumbnail); thumb = req.files.thumbnail[0].filename; }
    else if (req.body.remove_thumbnail === "1") { removeFile(dirs.thumbs, old.thumbnail); thumb = null; }
    q.updateCourse.run(c.title, c.description, c.category, c.level, thumb, c.published, old.id);
    res.json({ course: q.course.get(old.id) });
  });

  r.delete("/courses/:id", (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) return res.status(404).json({ error: "Course not found." });
    const lessons = q.lessonsOf.all(course.id);
    const files = q.filesOfCourse.all(course.id);
    q.deleteCourse.run(course.id);
    removeFile(dirs.thumbs, course.thumbnail);
    for (const l of lessons) removeFile(dirs.videos, l.video_file);
    for (const f of files) removeFile(dirs.files, f.stored_name);
    res.json({ ok: true });
  });

  r.post("/courses/:id/reorder", express.json(), (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) return res.status(404).json({ error: "Course not found." });
    const order = Array.isArray(req.body && req.body.order) ? req.body.order.map(Number) : [];
    tx(db, () => order.forEach((id, i) => q.setPos.run(i + 1, id, course.id)));
    q.touchCourse.run(course.id);
    res.json({ ok: true });
  });

  // ---------- lessons ----------
  const lessonUpload = withUpload([{ name: "video", maxCount: 1 }, { name: "files", maxCount: 25 }]);

  function readLesson(body) {
    const title = String(body.title || "").trim();
    if (!title) throw new Error("Lesson title is required.");
    const kind = ["video", "youtube", "text"].includes(body.kind) ? body.kind : "video";
    const videoUrl = String(body.video_url || "").trim();
    if (kind === "youtube" && !youtubeId(videoUrl) && !driveId(videoUrl)) throw new Error("Please paste a valid YouTube or Google Drive video link.");
    return {
      title: title.slice(0, 200),
      kind,
      video_url: kind === "youtube" ? videoUrl : null,
      content: String(body.content || "").slice(0, 100000),
      code: String(body.code || "").slice(0, 200000),
      code_lang: String(body.code_lang || "").trim().slice(0, 30),
      duration_sec: Math.max(0, Math.floor(Number(body.duration_sec) || 0)),
    };
  }

  function saveAttachments(req, lessonId) {
    for (const f of (req.files && req.files.files) || []) {
      q.insertFile.run(lessonId, f.originalname.slice(0, 200), f.filename, f.size);
    }
  }

  r.post("/courses/:id/lessons", lessonUpload, (req, res) => {
    const course = q.course.get(Number(req.params.id));
    if (!course) { cleanupRequestFiles(req); return res.status(404).json({ error: "Course not found." }); }
    let l;
    try { l = readLesson(req.body); } catch (e) { cleanupRequestFiles(req); return res.status(400).json({ error: e.message }); }
    const video = req.files && req.files.video ? req.files.video[0].filename : null;
    if (l.kind === "video" && !video) { cleanupRequestFiles(req); return res.status(400).json({ error: "Please choose a video file to upload." }); }
    if (l.kind !== "video" && video) removeFile(dirs.videos, video);
    const id = tx(db, () => {
      const info = q.insertLesson.run(course.id, l.title, l.kind, l.kind === "video" ? video : null, l.video_url,
        l.content, l.code, l.code_lang, l.duration_sec, q.maxPos.get(course.id).p + 1);
      const lid = Number(info.lastInsertRowid);
      saveAttachments(req, lid);
      q.touchCourse.run(course.id);
      return lid;
    });
    res.status(201).json({ lesson: { ...q.lesson.get(id), files: q.filesOf.all(id) } });
  });

  r.put("/lessons/:id", lessonUpload, (req, res) => {
    const old = q.lesson.get(Number(req.params.id));
    if (!old) { cleanupRequestFiles(req); return res.status(404).json({ error: "Lesson not found." }); }
    let l;
    try { l = readLesson(req.body); } catch (e) { cleanupRequestFiles(req); return res.status(400).json({ error: e.message }); }
    const newVideo = req.files && req.files.video ? req.files.video[0].filename : null;
    let video = old.video_file;
    if (l.kind === "video") {
      if (newVideo) { removeFile(dirs.videos, old.video_file); video = newVideo; }
      if (!video) { cleanupRequestFiles(req); return res.status(400).json({ error: "Please choose a video file to upload." }); }
    } else {
      if (newVideo) removeFile(dirs.videos, newVideo);
      removeFile(dirs.videos, old.video_file);
      video = null;
    }
    tx(db, () => {
      q.updateLesson.run(l.title, l.kind, video, l.video_url, l.content, l.code, l.code_lang, l.duration_sec, old.id);
      saveAttachments(req, old.id);
      q.touchCourse.run(old.course_id);
    });
    res.json({ lesson: { ...q.lesson.get(old.id), files: q.filesOf.all(old.id) } });
  });

  r.delete("/lessons/:id", (req, res) => {
    const l = q.lesson.get(Number(req.params.id));
    if (!l) return res.status(404).json({ error: "Lesson not found." });
    const files = q.filesOf.all(l.id);
    q.deleteLesson.run(l.id);
    removeFile(dirs.videos, l.video_file);
    for (const f of files) removeFile(dirs.files, f.stored_name);
    q.touchCourse.run(l.course_id);
    res.json({ ok: true });
  });

  r.delete("/files/:id", (req, res) => {
    const f = q.file.get(Number(req.params.id));
    if (!f) return res.status(404).json({ error: "File not found." });
    q.deleteFile.run(f.id);
    removeFile(dirs.files, f.stored_name);
    res.json({ ok: true });
  });

  // ---------- students ----------
  r.get("/users", (req, res) => {
    res.json({
      users: q.users.all().map((u) => ({
        ...u, progress: u.lessons_total ? Math.round((u.lessons_completed / u.lessons_total) * 100) : 0,
      })),
    });
  });

  r.get("/users/:id", (req, res) => {
    const u = q.userById.get(Number(req.params.id));
    if (!u) return res.status(404).json({ error: "Student not found." });
    const courses = q.userCourses.all(u.id).map((c) => ({
      ...c, progress: c.lesson_count ? Math.round((c.completed_count / c.lesson_count) * 100) : 0,
    }));
    const activity = q.userActivity.all(u.id);
    res.json({
      user: { id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at, last_login: u.last_login },
      total_time: activity.length ? db.prepare("SELECT COALESCE(SUM(seconds),0) s FROM activity WHERE user_id = ?").get(u.id).s : 0,
      courses,
      lessons: q.userLessons.all(u.id),
      activity,
    });
  });

  r.delete("/users/:id", (req, res) => {
    const info = q.deleteUser.run(Number(req.params.id));
    if (!info.changes) return res.status(400).json({ error: "Student not found (admins cannot be deleted here)." });
    res.json({ ok: true });
  });

  return r;
}

function youtubeId(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function driveId(url) {
  const m = String(url || "").match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : null;
}

module.exports = { adminApi, youtubeId, driveId };
