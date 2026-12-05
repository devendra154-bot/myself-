// Passwords (scrypt) and cookie sessions. No extra packages needed.
const crypto = require("node:crypto");

const SESSION_DAYS = 30;
const COOKIES = { student: "di_session", admin: "di_admin" };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

function verifyPassword(password, stored) {
  const [algo, saltHex, hashHex] = String(stored || "").split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (!k) continue;
    try { out[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch { out[k] = part.slice(i + 1).trim(); }
  }
  return out;
}

function makeAuth(db, { secureCookies, adminEmail }) {
  const insertSession = db.prepare("INSERT INTO sessions (token, user_id, kind, expires_at) VALUES (?, ?, ?, ?)");
  const findSession = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.created_at, u.last_login, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.kind = ?`);
  const deleteSession = db.prepare("DELETE FROM sessions WHERE token = ?");
  const purge = db.prepare("DELETE FROM sessions WHERE expires_at < ?");

  function setCookie(res, kind, token, maxAgeSec) {
    const parts = [
      `${COOKIES[kind]}=${token}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${maxAgeSec}`,
    ];
    if (secureCookies) parts.push("Secure");
    res.append("Set-Cookie", parts.join("; "));
  }

  function startSession(res, userId, kind) {
    purge.run(Date.now());
    const token = crypto.randomBytes(32).toString("hex");
    const maxAge = SESSION_DAYS * 24 * 3600;
    insertSession.run(token, userId, kind, Date.now() + maxAge * 1000);
    setCookie(res, kind, token, maxAge);
  }

  function endSession(req, res, kind) {
    const token = parseCookies(req.headers.cookie)[COOKIES[kind]];
    if (token) deleteSession.run(token);
    setCookie(res, kind, "", 0);
  }

  function currentUser(req, kind) {
    const token = parseCookies(req.headers.cookie)[COOKIES[kind]];
    if (!token) return null;
    const row = findSession.get(token, kind);
    if (!row) return null;
    if (row.expires_at < Date.now()) { deleteSession.run(token); return null; }
    // Admin pages only ever accept the one owner email.
    if (kind === "admin" && (row.role !== "admin" || String(row.email).toLowerCase() !== adminEmail)) return null;
    delete row.expires_at;
    return row;
  }

  // Express middlewares
  const requireStudent = (req, res, next) => {
    const user = currentUser(req, "student");
    if (!user) return res.status(401).json({ error: "Please log in first." });
    req.user = user;
    next();
  };
  const requireAdmin = (req, res, next) => {
    const user = currentUser(req, "admin");
    if (!user) return res.status(401).json({ error: "Admin login required." });
    req.admin = user;
    next();
  };

  return { startSession, endSession, currentUser, requireStudent, requireAdmin };
}

module.exports = { hashPassword, verifyPassword, makeAuth, parseCookies };
