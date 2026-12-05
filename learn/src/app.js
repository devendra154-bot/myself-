// Builds the Express apps: the student website and the admin control panel.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const express = require("express");
const { openDb } = require("./db");
const { makeAuth, hashPassword } = require("./auth");
const { studentApi } = require("./student-api");
const { adminApi } = require("./admin-api");

const ROOT = path.join(__dirname, "..");
// The ONE email that can use the admin panel. No other account can ever be admin.
const OWNER_EMAIL = "2465devendra@gmail.com";

function loadConfig(env = process.env) {
  const dataDir = path.resolve(env.DATA_DIR || path.join(ROOT, "data"));
  return {
    port: Number(env.PORT) || 4000,
    adminPort: env.ADMIN_PORT ? Number(env.ADMIN_PORT) : null,
    dataDir,
    uploadDir: path.join(dataDir, "uploads"),
    maxUploadMb: Number(env.MAX_UPLOAD_MB) || 2048,
    timeZone: env.TIMEZONE || "Asia/Kolkata",
    secureCookies: env.SECURE_COOKIES === "1" || env.NODE_ENV === "production",
    adminEmail: (env.ADMIN_EMAIL || OWNER_EMAIL).trim().toLowerCase(),
    adminPassword: env.ADMIN_PASSWORD || "",
    adminName: env.ADMIN_NAME || "Dev Inventor Admin",
    // Links between the two websites. Defaults work when both run on one server.
    studentUrl: env.STUDENT_URL || "/",
    adminUrl: env.ADMIN_URL || "/admin/",
  };
}

// Make sure there is an admin account. Uses ADMIN_EMAIL / ADMIN_PASSWORD, or creates
// a random password the first time and saves it in data/admin-login.txt.
function ensureAdmin(db, config, log = console.log) {
  const email = config.adminEmail;
  // Nobody except the owner email may keep the admin role.
  const demoted = db.prepare("UPDATE users SET role = 'student' WHERE role = 'admin' AND email != ?").run(email);
  if (demoted.changes) {
    db.prepare("DELETE FROM sessions WHERE kind = 'admin' AND user_id NOT IN (SELECT id FROM users WHERE email = ?)").run(email);
    log(`[admin] removed admin rights from ${demoted.changes} other account(s)`);
  }
  const savePassword = (password) => {
    const file = path.join(config.dataDir, "admin-login.txt");
    fs.writeFileSync(file, `Dev Inventor admin login\nEmail: ${email}\nPassword: ${password}\n`, { mode: 0o600 });
    log(`[admin] admin password for ${email} saved in ${file}`);
  };
  const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (existing) {
    if (existing.role !== "admin") {
      // Someone registered the owner email as a student (emails aren't verified). Take it back:
      // make it admin with the owner's password, and log out whoever was using it.
      const password = config.adminPassword || crypto.randomBytes(9).toString("base64url");
      db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?").run(hashPassword(password), existing.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
      log(`[admin] ${email} reclaimed as the admin account`);
      if (!config.adminPassword) savePassword(password);
    } else if (config.adminPassword && process.env.ADMIN_RESET_PASSWORD === "1") {
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(config.adminPassword), existing.id);
      log(`[admin] password reset for ${email}`);
    }
    return;
  }
  const password = config.adminPassword || crypto.randomBytes(9).toString("base64url");
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
    .run(config.adminName, email, hashPassword(password));
  log(`[admin] created admin account ${email}`);
  if (!config.adminPassword) savePassword(password);
}

function securityHeaders(req, res, next) {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "same-origin");
  res.set("X-Frame-Options", "SAMEORIGIN");
  next();
}

// Only accept state-changing requests from our own pages (blocks cross-site form posts).
function sameOriginOnly(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "Cross-site request blocked." });
    } catch { return res.status(403).json({ error: "Bad origin." }); }
  }
  next();
}

function createApps(config = loadConfig(), { log = console.log } = {}) {
  const db = openDb(config.dataDir);
  ensureAdmin(db, config, log);
  const auth = makeAuth(db, { secureCookies: config.secureCookies, adminEmail: config.adminEmail });
  const ctx = { db, auth, config };

  const videoDir = path.join(config.uploadDir, "videos");
  const fileDir = path.join(config.uploadDir, "files");
  const thumbDir = path.join(config.uploadDir, "thumbs");

  const lessonById = db.prepare("SELECT l.*, c.published FROM lessons l JOIN courses c ON c.id = l.course_id WHERE l.id = ?");
  const fileById = db.prepare(`SELECT f.*, c.published FROM lesson_files f JOIN lessons l ON l.id = f.lesson_id
    JOIN courses c ON c.id = l.course_id WHERE f.id = ?`);

  // Media: lesson videos and source files need a login; course thumbnails are public.
  function media() {
    const m = express.Router();
    const viewer = (req) => auth.currentUser(req, "admin") ? "admin" : auth.currentUser(req, "student") ? "student" : null;
    m.get("/video/:id", (req, res) => {
      const who = viewer(req);
      if (!who) return res.status(401).send("Please log in to watch this video.");
      const l = lessonById.get(Number(req.params.id));
      if (!l || !l.video_file || (who === "student" && !l.published)) return res.status(404).send("Video not found.");
      res.set("Cache-Control", "private, max-age=3600");
      res.sendFile(path.basename(l.video_file), { root: videoDir, acceptRanges: true }, (err) => {
        if (err && !res.headersSent) res.status(404).send("Video file missing.");
      });
    });
    m.get("/file/:id", (req, res) => {
      const who = viewer(req);
      if (!who) return res.status(401).send("Please log in to download this file.");
      const f = fileById.get(Number(req.params.id));
      if (!f || (who === "student" && !f.published)) return res.status(404).send("File not found.");
      res.download(path.join(fileDir, path.basename(f.stored_name)), f.original_name, (err) => {
        if (err && !res.headersSent) res.status(404).send("File missing.");
      });
    });
    m.use("/thumb", express.static(thumbDir, { maxAge: "7d", index: false }));
    return m;
  }

  function base() {
    const app = express();
    app.disable("x-powered-by");
    app.set("trust proxy", 1);
    app.use(securityHeaders);
    app.get("/health", (req, res) => res.json({ ok: true }));
    app.use("/media", media());
    app.use("/assets", express.static(path.join(ROOT, "public", "assets"), { maxAge: "1h" }));
    return app;
  }

  function mountAdmin(app, prefix) {
    app.use(`${prefix}api/admin`, sameOriginOnly, adminApi(ctx));
    app.use(prefix || "/", express.static(path.join(ROOT, "admin"), { extensions: ["html"] }));
  }

  // Student website (+ admin panel at /admin unless it runs on its own port).
  const student = base();
  student.use("/api", sameOriginOnly, studentApi(ctx));
  if (!config.adminPort) {
    // "/admin" -> "/admin/" so the panel's relative links work (Express treats both the same otherwise).
    student.use((req, res, next) => {
      const [p, qs] = req.originalUrl.split("?");
      if (p === "/admin") return res.redirect(301, "/admin/" + (qs ? "?" + qs : ""));
      next();
    });
    mountAdmin(student, "/admin/");
  }
  student.use(express.static(path.join(ROOT, "public"), { extensions: ["html"] }));

  // Separate admin website (only when ADMIN_PORT is set).
  let admin = null;
  if (config.adminPort) {
    admin = base();
    mountAdmin(admin, "/");
  }

  for (const app of [student, admin].filter(Boolean)) {
    app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));
    app.use((req, res) => res.status(404).sendFile(path.join(ROOT, "public", "404.html")));
    // eslint-disable-next-line no-unused-vars
    app.use((err, req, res, next) => {
      log("[error]", err && err.stack ? err.stack : err);
      if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "Bad request body." });
      res.status(500).json({ error: "Something went wrong. Please try again." });
    });
  }

  return { student, admin, db, config };
}

module.exports = { createApps, loadConfig, ensureAdmin, OWNER_EMAIL };
