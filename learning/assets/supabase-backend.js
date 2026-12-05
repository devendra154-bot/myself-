// Dev Inventor on Supabase (free): answers the same calls the pages make to the Node server,
// using Supabase Auth, database and storage. Loaded only in the GitHub Pages build.
(() => {
  const cfg = window.DEVINVENTOR_SUPABASE || {};
  const OWNER = "2465devendra@gmail.com";
  const FREE_LIMIT_MB = Number(cfg.maxUploadMb) || 50; // Supabase free plan: 50 MB per file
  if (!cfg.url || !cfg.anonKey || !window.supabase) {
    window.DI_BACKEND = {
      student: async () => { throw Object.assign(new Error("Website is not connected to Supabase yet (see learn/README.md)."), { status: 503 }); },
      admin: async () => { throw Object.assign(new Error("Website is not connected to Supabase yet (see learn/README.md)."), { status: 503 }); },
    };
    return;
  }
  const sb = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }); };
  const must = ({ data, error }) => { if (error) fail(error.message || "Something went wrong."); return data; };
  const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);

  async function session() { const { data } = await sb.auth.getSession(); return data.session; }
  async function profile(uid) {
    const { data } = await sb.from("profiles").select("*").eq("id", uid).maybeSingle();
    return data;
  }
  async function currentUser() {
    const s = await session();
    if (!s) return null;
    const p = await profile(s.user.id);
    return { id: s.user.id, email: s.user.email, name: (p && p.name) || s.user.email.split("@")[0], created_at: p && p.created_at, last_login: p && p.last_login };
  }
  async function needUser() { const u = await currentUser(); if (!u) fail("Please log in first.", 401); return u; }
  async function isAdmin() { const { data } = await sb.rpc("is_admin"); return data === true; }
  async function needAdmin() {
    const u = await currentUser();
    if (!u || u.email.toLowerCase() !== OWNER || !(await isAdmin())) fail("Admin login required.", 401);
    return u;
  }
  const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const signed = async (bucket, path, opts) => {
    const { data } = await sb.storage.from(bucket).createSignedUrl(path, 4 * 3600, opts);
    return data && data.signedUrl;
  };

  // ---------------- student website ----------------
  async function student(method, path, body = {}) {
    let m;
    const route = `${method} ${path}`;

    if (route === "GET /me") { const u = await currentUser(); return { user: u && { id: u.id, name: u.name, email: u.email } }; }
    if (route === "GET /site") return { name: "Dev Inventor", adminUrl: "admin/", studentUrl: "../" };

    if (route === "POST /signup") {
      const name = String(body.name || "").trim(), email = String(body.email || "").trim().toLowerCase(), password = String(body.password || "");
      if (name.length < 2) fail("Please enter your full name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please enter a valid email address.");
      if (password.length < 6) fail("Password must be at least 6 characters.");
      if (email === OWNER) fail("This email is reserved. Please use a different email.", 409);
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
      if (error) fail(/registered|exists/i.test(error.message) ? "An account with this email already exists. Please log in." : error.message, 409);
      if (!data.session) fail("Account created! Please open the confirmation email we sent you, then log in.", 200);
      await sb.rpc("touch_login");
      return { user: { id: data.user.id, name, email } };
    }
    if (route === "POST /login") {
      const { data, error } = await sb.auth.signInWithPassword({ email: String(body.email || "").trim().toLowerCase(), password: String(body.password || "") });
      if (error) fail(/confirm/i.test(error.message) ? "Please confirm your email first (check your inbox)." : "Wrong email or password.", 401);
      await sb.rpc("touch_login");
      return { user: { id: data.user.id, email: data.user.email } };
    }
    if (route === "POST /logout") { await sb.auth.signOut(); return { ok: true }; }

    if (route === "GET /courses") {
      const courses = must(await sb.from("courses").select("id,title,description,category,level,thumbnail,updated_at").eq("published", true).order("created_at", { ascending: false }));
      const stats = new Map((must(await sb.rpc("course_stats")) || []).map((s) => [s.course_id, s]));
      for (const c of courses) { const s = stats.get(c.id) || {}; c.lesson_count = s.lesson_count || 0; c.total_duration = s.total_duration || 0; }
      const u = await currentUser();
      if (u) {
        const enrolled = new Set(must(await sb.from("enrollments").select("course_id").eq("user_id", u.id)).map((e) => e.course_id));
        const done = must(await sb.from("lesson_progress").select("lesson_id, lessons(course_id)").eq("user_id", u.id).eq("completed", true));
        const byCourse = {};
        for (const p of done) if (p.lessons) byCourse[p.lessons.course_id] = (byCourse[p.lessons.course_id] || 0) + 1;
        for (const c of courses) { c.enrolled = enrolled.has(c.id); c.completed_count = byCourse[c.id] || 0; c.progress = pct(c.completed_count, c.lesson_count); }
      }
      return { courses };
    }

    if ((m = route.match(/^GET \/courses\/(\d+)$/))) {
      const id = +m[1];
      const course = must(await sb.from("courses").select("id,title,description,category,level,thumbnail").eq("id", id).eq("published", true).maybeSingle());
      if (!course) fail("Course not found.", 404);
      const lessons = must(await sb.rpc("course_outline", { p_course: id }));
      const out = { course, lessons, enrolled: false, progress: 0 };
      const u = await currentUser();
      if (u) {
        out.enrolled = !!must(await sb.from("enrollments").select("course_id").eq("user_id", u.id).eq("course_id", id)).length;
        const ids = lessons.map((l) => l.id);
        const prog = new Map(ids.length ? must(await sb.from("lesson_progress").select("lesson_id,completed,time_spent").eq("user_id", u.id).in("lesson_id", ids)).map((p) => [p.lesson_id, p]) : []);
        let done = 0, time = 0;
        for (const l of lessons) { const p = prog.get(l.id); l.completed = !!(p && p.completed); l.time_spent = p ? p.time_spent : 0; if (l.completed) done++; time += l.time_spent; }
        out.completed_count = done; out.time_spent = time; out.progress = pct(done, lessons.length);
        const next = lessons.find((l) => !l.completed);
        out.next_lesson_id = (next || lessons[0] || {}).id || null;
      }
      return out;
    }
    if ((m = route.match(/^POST \/courses\/(\d+)\/enroll$/))) {
      const u = await needUser();
      await sb.from("enrollments").upsert({ user_id: u.id, course_id: +m[1] }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
      return { ok: true };
    }

    if ((m = route.match(/^GET \/lessons\/(\d+)$/))) {
      const u = await needUser();
      const id = +m[1];
      const L = must(await sb.from("lessons").select("*").eq("id", id).maybeSingle());
      if (!L) fail("Lesson not found.", 404);
      must(await sb.rpc("open_lesson", { p_lesson: id }));
      const course = must(await sb.from("courses").select("id,title").eq("id", L.course_id).single());
      const all = must(await sb.rpc("course_outline", { p_course: L.course_id }));
      const prog = new Map(must(await sb.from("lesson_progress").select("lesson_id,completed,time_spent,position_sec").eq("user_id", u.id).in("lesson_id", all.map((l) => l.id))).map((p) => [p.lesson_id, p]));
      const mine = prog.get(id) || { completed: false, time_spent: 0, position_sec: 0 };
      const files = must(await sb.from("lesson_files").select("id,original_name,size,path").eq("lesson_id", id).order("id"));
      const idx = all.findIndex((l) => l.id === id);
      return {
        course,
        lesson: {
          id: L.id, title: L.title, kind: L.kind,
          video_src: L.kind === "video" && L.video_path ? await signed("videos", L.video_path) : null,
          video_url: L.kind === "youtube" ? L.video_url : null,
          content: L.content, code: L.code, code_lang: L.code_lang, duration_sec: L.duration_sec,
          files: await Promise.all(files.map(async (f) => ({ id: f.id, original_name: f.original_name, size: f.size, url: await signed("files", f.path, { download: f.original_name }) }))),
        },
        progress: { completed: !!mine.completed, time_spent: mine.time_spent, position_sec: mine.position_sec },
        outline: all.map((l) => ({ id: l.id, title: l.title, kind: l.kind, completed: !!(prog.get(l.id) || {}).completed })),
        prev_id: idx > 0 ? all[idx - 1].id : null,
        next_id: idx >= 0 && idx < all.length - 1 ? all[idx + 1].id : null,
        course_progress: pct(all.filter((l) => (prog.get(l.id) || {}).completed).length, all.length),
      };
    }
    if ((m = route.match(/^POST \/lessons\/(\d+)\/heartbeat$/))) {
      await needUser();
      const total = must(await sb.rpc("heartbeat", { p_lesson: +m[1], p_seconds: Math.floor(body.seconds || 0), p_position: Math.floor(body.position || 0) }));
      return { ok: true, time_spent: total };
    }
    if ((m = route.match(/^POST \/lessons\/(\d+)\/complete$/))) {
      await needUser();
      const completed = body.completed !== false;
      const p = must(await sb.rpc("set_complete", { p_lesson: +m[1], p_completed: completed }));
      return { ok: true, completed, course_progress: p };
    }

    if (route === "GET /dashboard") {
      const u = await needUser();
      const enr = must(await sb.from("enrollments").select("course_id,enrolled_at,courses(id,title,thumbnail,category,level,published)").eq("user_id", u.id));
      const prog = must(await sb.from("lesson_progress").select("lesson_id,completed,time_spent,updated_at,lessons(id,title,course_id,position)").eq("user_id", u.id));
      const courses = [];
      for (const e of enr) {
        if (!e.courses || !e.courses.published) continue;
        const outline = must(await sb.rpc("course_outline", { p_course: e.course_id }));
        const mine = prog.filter((p) => p.lessons && p.lessons.course_id === e.course_id);
        const doneIds = new Set(mine.filter((p) => p.completed).map((p) => p.lesson_id));
        const next = outline.find((l) => !doneIds.has(l.id));
        const last = mine.reduce((a, p) => (!a || p.updated_at > a ? p.updated_at : a), null);
        courses.push({
          ...e.courses, enrolled_at: e.enrolled_at, lesson_count: outline.length, completed_count: doneIds.size,
          time_spent: mine.reduce((s, p) => s + p.time_spent, 0), last_active: last,
          progress: pct(doneIds.size, outline.length), next_lesson: next ? { id: next.id, title: next.title } : null,
        });
      }
      courses.sort((a, b) => String(b.last_active || b.enrolled_at).localeCompare(String(a.last_active || a.enrolled_at)));
      const days = Array.from({ length: 7 }, (_, i) => dayKey(new Date(Date.now() - (6 - i) * 864e5)));
      const acts = must(await sb.from("activity").select("day,seconds").eq("user_id", u.id));
      const byDay = new Map(acts.map((a) => [a.day, a.seconds]));
      const week = days.map((d) => ({ day: d, seconds: byDay.get(d) || 0 }));
      const recent = prog.filter((p) => p.lessons).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
      return {
        user: { id: u.id, name: u.name, email: u.email, member_since: u.created_at, last_login: u.last_login },
        stats: {
          total_time: acts.reduce((s, a) => s + a.seconds, 0),
          week_time: week.reduce((s, d) => s + d.seconds, 0),
          today_time: week[6].seconds,
          courses_enrolled: courses.length,
          courses_completed: courses.filter((c) => c.lesson_count && c.completed_count >= c.lesson_count).length,
          lessons_completed: prog.filter((p) => p.completed).length,
        },
        week, courses,
        continue: (courses.find((c) => c.next_lesson) || {}).next_lesson || (recent ? { id: recent.lessons.id, title: recent.lessons.title } : null),
      };
    }
    fail("Not found.", 404);
  }

  // ---------------- admin panel ----------------
  function checkSize(file) {
    if (file && file.size > FREE_LIMIT_MB * 1024 * 1024)
      fail(`"${file.name}" is ${(file.size / 1048576).toFixed(0)} MB. The free plan allows ${FREE_LIMIT_MB} MB per file – upload big videos to YouTube (Unlisted) or Google Drive and add it as a "YouTube / Google Drive" lesson.`);
  }
  const ext = (name) => (String(name).match(/\.[a-z0-9]{1,8}$/i) || [""])[0].toLowerCase();
  const rand = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  // Upload with a progress bar (supabase-js has no progress events, so use the REST endpoint).
  async function put(bucket, file, onProgress) {
    checkSize(file);
    const s = await session();
    const path = `${rand()}${ext(file.name)}`;
    await new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open("POST", `${cfg.url}/storage/v1/object/${bucket}/${path}`);
      x.setRequestHeader("Authorization", `Bearer ${s.access_token}`);
      x.setRequestHeader("apikey", cfg.anonKey);
      x.setRequestHeader("x-upsert", "false");
      if (file.type) x.setRequestHeader("Content-Type", file.type);
      x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
      x.onload = () => (x.status < 300 ? resolve() : reject(Object.assign(new Error(`Upload failed: ${(() => { try { return JSON.parse(x.responseText).message; } catch { return x.status; } })()}`), { status: 400 })));
      x.onerror = () => reject(new Error("Network error while uploading."));
      x.send(file);
    });
    return path;
  }
  const removeObjects = async (bucket, paths) => { const p = paths.filter(Boolean); if (p.length) await sb.storage.from(bucket).remove(p); };
  const field = (fd, k) => (fd instanceof FormData ? fd.get(k) : fd && fd[k]);

  function readCourse(fd) {
    const title = String(field(fd, "title") || "").trim();
    if (!title) fail("Course title is required.");
    const lv = field(fd, "level");
    return {
      title: title.slice(0, 200), description: String(field(fd, "description") || "").slice(0, 20000),
      category: String(field(fd, "category") || "").trim().slice(0, 80),
      level: ["Beginner", "Intermediate", "Advanced"].includes(lv) ? lv : "Beginner",
      published: ["1", "true", "on"].includes(String(field(fd, "published"))),
    };
  }
  const driveOk = (u) => /drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/.test(String(u || ""));
  const ytOk = (u) => driveOk(u) || /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.test(String(u || ""));
  function readLesson(fd) {
    const title = String(field(fd, "title") || "").trim();
    if (!title) fail("Lesson title is required.");
    const kind = ["video", "youtube", "text"].includes(field(fd, "kind")) ? field(fd, "kind") : "video";
    const video_url = String(field(fd, "video_url") || "").trim();
    if (kind === "youtube" && !ytOk(video_url)) fail("Please paste a valid YouTube or Google Drive video link.");
    return {
      title: title.slice(0, 200), kind, video_url: kind === "youtube" ? video_url : null,
      content: String(field(fd, "content") || ""), code: String(field(fd, "code") || ""),
      code_lang: String(field(fd, "code_lang") || "").trim().slice(0, 30),
      duration_sec: Math.max(0, Math.floor(Number(field(fd, "duration_sec")) || 0)),
    };
  }
  async function uploadFiles(fd, lessonId, onProgress) {
    const files = fd.getAll("files").filter((f) => f && f.size);
    files.forEach(checkSize);
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const path = await put("files", f, (p) => onProgress && onProgress((i + p) / files.length));
      must(await sb.from("lesson_files").insert({ lesson_id: lessonId, original_name: f.name.slice(0, 200), path, size: f.size }));
    }
  }
  const touch = (cid) => sb.from("courses").update({ updated_at: new Date().toISOString() }).eq("id", cid);

  async function usersSummary() {
    const [profiles, admins, enr, prog, acts, stats] = await Promise.all([
      sb.from("profiles").select("*").order("created_at", { ascending: false }).then(must),
      sb.from("admins").select("user_id").then(must),
      sb.from("enrollments").select("user_id,course_id").then(must),
      sb.from("lesson_progress").select("user_id,completed").then(must),
      sb.from("activity").select("user_id,seconds").then(must),
      sb.rpc("course_stats").then(must),
    ]);
    const adminIds = new Set(admins.map((a) => a.user_id));
    const lessonsIn = new Map(stats.map((s) => [s.course_id, s.lesson_count]));
    return profiles.map((p) => {
      const myEnr = enr.filter((e) => e.user_id === p.id);
      const total = myEnr.reduce((s, e) => s + (lessonsIn.get(e.course_id) || 0), 0);
      const done = prog.filter((x) => x.user_id === p.id && x.completed).length;
      return {
        id: p.id, name: p.name, email: p.email, role: adminIds.has(p.id) ? "admin" : "student", created_at: p.created_at, last_login: p.last_login,
        courses_enrolled: myEnr.length, lessons_completed: done, lessons_total: total, progress: pct(done, total),
        total_time: acts.filter((a) => a.user_id === p.id).reduce((s, a) => s + a.seconds, 0),
      };
    });
  }

  async function admin(method, path, body, onProgress) {
    let m;
    const route = `${method} ${path}`;
    if (route === "POST /login") {
      const email = String(body.email || "").trim().toLowerCase();
      if (email !== OWNER) fail("Only the Dev Inventor owner's email has access to the admin panel.", 401);
      const { error } = await sb.auth.signInWithPassword({ email, password: String(body.password || "") });
      if (error) fail("Wrong password.", 401);
      if (!(await isAdmin())) { await sb.auth.signOut(); fail("This account is not set up as admin yet. Run learn/supabase/schema.sql once more.", 401); }
      await sb.rpc("touch_login");
      const u = await currentUser();
      return { admin: { id: u.id, name: u.name, email: u.email } };
    }
    if (route === "POST /logout") { await sb.auth.signOut(); return { ok: true }; }
    if (route === "GET /me") {
      const u = await currentUser();
      const ok = u && u.email.toLowerCase() === OWNER && (await isAdmin());
      return { admin: ok ? { id: u.id, name: u.name, email: u.email } : null, studentUrl: "../" };
    }

    const me = await needAdmin();

    if (route === "POST /password") {
      const { error } = await sb.auth.signInWithPassword({ email: me.email, password: String(body.current || "") });
      if (error) fail("Current password is wrong.");
      if (String(body.next || "").length < 8) fail("New password must be at least 8 characters.");
      must(await sb.auth.updateUser({ password: String(body.next) }));
      return { ok: true };
    }

    if (route === "GET /stats") {
      const users = await usersSummary();
      const students = users.filter((u) => u.role === "student");
      const [courses, lessons, enr, done, acts] = await Promise.all([
        sb.from("courses").select("id,published").then(must),
        sb.from("lessons").select("id", { count: "exact", head: true }),
        sb.from("enrollments").select("user_id", { count: "exact", head: true }),
        sb.from("lesson_progress").select("user_id", { count: "exact", head: true }).eq("completed", true),
        sb.from("activity").select("seconds").then(must),
      ]);
      const weekAgo = Date.now() - 7 * 864e5;
      return {
        stats: {
          students: students.length, active_week: students.filter((u) => u.last_login && new Date(u.last_login) > weekAgo).length,
          courses: courses.length, published_courses: courses.filter((c) => c.published).length,
          lessons: lessons.count || 0, enrollments: enr.count || 0, lessons_completed: done.count || 0,
          total_time: acts.reduce((s, a) => s + a.seconds, 0),
        },
        recent_students: students.slice(0, 5),
      };
    }

    if (route === "GET /courses") {
      const courses = must(await sb.from("courses").select("*").order("created_at", { ascending: false }));
      const stats = new Map(must(await sb.rpc("course_stats")).map((s) => [s.course_id, s.lesson_count]));
      const enr = must(await sb.from("enrollments").select("course_id"));
      return { courses: courses.map((c) => ({ ...c, published: c.published ? 1 : 0, lesson_count: stats.get(c.id) || 0, enrolled_count: enr.filter((e) => e.course_id === c.id).length })) };
    }
    if ((m = route.match(/^GET \/courses\/(\d+)$/))) {
      const id = +m[1];
      const course = must(await sb.from("courses").select("*").eq("id", id).maybeSingle());
      if (!course) fail("Course not found.", 404);
      course.published = course.published ? 1 : 0;
      const lessons = must(await sb.from("lessons").select("*, files:lesson_files(*)").eq("course_id", id).order("position").order("id"));
      for (const l of lessons) { l.video_file = l.video_path; l.files.sort((a, b) => a.id - b.id); }
      const enr = must(await sb.from("enrollments").select("user_id,enrolled_at").eq("course_id", id).order("enrolled_at", { ascending: false }));
      const ids = enr.map((e) => e.user_id);
      const profiles = ids.length ? must(await sb.from("profiles").select("id,name,email").in("id", ids)) : [];
      const lessonIds = lessons.map((l) => l.id);
      const prog = ids.length && lessonIds.length ? must(await sb.from("lesson_progress").select("user_id,completed,time_spent").in("lesson_id", lessonIds).in("user_id", ids)) : [];
      const students = enr.map((e) => {
        const p = profiles.find((x) => x.id === e.user_id) || { name: "?", email: "" };
        const mine = prog.filter((x) => x.user_id === e.user_id);
        const done = mine.filter((x) => x.completed).length;
        return { id: e.user_id, name: p.name, email: p.email, enrolled_at: e.enrolled_at, completed_count: done, time_spent: mine.reduce((s, x) => s + x.time_spent, 0), progress: pct(done, lessons.length) };
      });
      return { course, lessons, students };
    }
    if (route === "POST /courses") {
      const c = readCourse(body);
      const file = body.get("thumbnail");
      if (file && file.size) { c.thumb_path = await put("thumbs", file); c.thumbnail = sb.storage.from("thumbs").getPublicUrl(c.thumb_path).data.publicUrl; }
      const course = must(await sb.from("courses").insert(c).select().single());
      return { course };
    }
    if ((m = route.match(/^PUT \/courses\/(\d+)$/))) {
      const id = +m[1];
      const old = must(await sb.from("courses").select("*").eq("id", id).maybeSingle());
      if (!old) fail("Course not found.", 404);
      const c = readCourse(body);
      const file = body.get("thumbnail");
      if (file && file.size) {
        c.thumb_path = await put("thumbs", file);
        c.thumbnail = sb.storage.from("thumbs").getPublicUrl(c.thumb_path).data.publicUrl;
        await removeObjects("thumbs", [old.thumb_path]);
      } else if (body.get("remove_thumbnail") === "1") { await removeObjects("thumbs", [old.thumb_path]); c.thumb_path = null; c.thumbnail = null; }
      c.updated_at = new Date().toISOString();
      return { course: must(await sb.from("courses").update(c).eq("id", id).select().single()) };
    }
    if ((m = route.match(/^DELETE \/courses\/(\d+)$/))) {
      const id = +m[1];
      const old = must(await sb.from("courses").select("*").eq("id", id).maybeSingle());
      if (!old) fail("Course not found.", 404);
      const lessons = must(await sb.from("lessons").select("id,video_path, files:lesson_files(path)").eq("course_id", id));
      must(await sb.from("courses").delete().eq("id", id));
      await removeObjects("thumbs", [old.thumb_path]);
      await removeObjects("videos", lessons.map((l) => l.video_path));
      await removeObjects("files", lessons.flatMap((l) => l.files.map((f) => f.path)));
      return { ok: true };
    }
    if ((m = route.match(/^POST \/courses\/(\d+)\/reorder$/))) {
      const order = (body.order || []).map(Number);
      for (let i = 0; i < order.length; i++) must(await sb.from("lessons").update({ position: i + 1 }).eq("id", order[i]).eq("course_id", +m[1]));
      await touch(+m[1]);
      return { ok: true };
    }

    if ((m = route.match(/^POST \/courses\/(\d+)\/lessons$/))) {
      const cid = +m[1];
      const l = readLesson(body);
      const video = body.get("video");
      const files = body.getAll("files").filter((f) => f && f.size);
      if (l.kind === "video" && !(video && video.size)) fail("Please choose a video file to upload.");
      [video, ...files].forEach((f) => f && f.size && checkSize(f));
      const share = video && video.size && l.kind === "video" ? 0.9 : 0;
      if (share) l.video_path = await put("videos", video, (p) => onProgress && onProgress(p * share));
      const { data: last } = await sb.from("lessons").select("position").eq("course_id", cid).order("position", { ascending: false }).limit(1);
      l.position = ((last && last[0] && last[0].position) || 0) + 1;
      const lesson = must(await sb.from("lessons").insert({ ...l, course_id: cid }).select().single());
      await uploadFiles(body, lesson.id, (p) => onProgress && onProgress(share + p * (1 - share)));
      await touch(cid);
      if (onProgress) onProgress(1);
      return { lesson };
    }
    if ((m = route.match(/^PUT \/lessons\/(\d+)$/))) {
      const id = +m[1];
      const old = must(await sb.from("lessons").select("*").eq("id", id).maybeSingle());
      if (!old) fail("Lesson not found.", 404);
      const l = readLesson(body);
      const video = body.get("video");
      [video, ...body.getAll("files")].forEach((f) => f && f.size && checkSize(f));
      if (l.kind === "video") {
        if (video && video.size) { l.video_path = await put("videos", video, (p) => onProgress && onProgress(p * 0.9)); await removeObjects("videos", [old.video_path]); }
        else if (!old.video_path) fail("Please choose a video file to upload.");
      } else { l.video_path = null; await removeObjects("videos", [old.video_path]); }
      const lesson = must(await sb.from("lessons").update(l).eq("id", id).select().single());
      await uploadFiles(body, id, (p) => onProgress && onProgress(0.9 + p * 0.1));
      await touch(old.course_id);
      return { lesson };
    }
    if ((m = route.match(/^DELETE \/lessons\/(\d+)$/))) {
      const id = +m[1];
      const old = must(await sb.from("lessons").select("*, files:lesson_files(path)").eq("id", id).maybeSingle());
      if (!old) fail("Lesson not found.", 404);
      must(await sb.from("lessons").delete().eq("id", id));
      await removeObjects("videos", [old.video_path]);
      await removeObjects("files", old.files.map((f) => f.path));
      await touch(old.course_id);
      return { ok: true };
    }
    if ((m = route.match(/^DELETE \/files\/(\d+)$/))) {
      const f = must(await sb.from("lesson_files").select("*").eq("id", +m[1]).maybeSingle());
      if (!f) fail("File not found.", 404);
      must(await sb.from("lesson_files").delete().eq("id", f.id));
      await removeObjects("files", [f.path]);
      return { ok: true };
    }

    if (route === "GET /users") return { users: await usersSummary() };
    if ((m = route.match(/^GET \/users\/([0-9a-f-]{36})$/))) {
      const uid = m[1];
      const p = must(await sb.from("profiles").select("*").eq("id", uid).maybeSingle());
      if (!p) fail("Student not found.", 404);
      const isAdm = !!must(await sb.from("admins").select("user_id").eq("user_id", uid)).length;
      const enr = must(await sb.from("enrollments").select("course_id,enrolled_at,courses(id,title)").eq("user_id", uid).order("enrolled_at", { ascending: false }));
      const prog = must(await sb.from("lesson_progress").select("lesson_id,completed,completed_at,time_spent,updated_at,lessons(id,title,course_id,position)").eq("user_id", uid));
      const stats = new Map(must(await sb.rpc("course_stats")).map((s) => [s.course_id, s.lesson_count]));
      const activity = must(await sb.from("activity").select("day,seconds").eq("user_id", uid).order("day", { ascending: false }).limit(30));
      const allActs = must(await sb.from("activity").select("seconds").eq("user_id", uid));
      const courses = enr.filter((e) => e.courses).map((e) => {
        const mine = prog.filter((x) => x.lessons && x.lessons.course_id === e.course_id);
        const done = mine.filter((x) => x.completed).length, total = stats.get(e.course_id) || 0;
        const last = mine.reduce((a, x) => (!a || x.updated_at > a ? x.updated_at : a), null);
        return { id: e.course_id, title: e.courses.title, enrolled_at: e.enrolled_at, lesson_count: total, completed_count: done, time_spent: mine.reduce((s, x) => s + x.time_spent, 0), last_active: last, progress: pct(done, total) };
      });
      const lessons = prog.filter((x) => x.lessons).sort((a, b) => a.lessons.course_id - b.lessons.course_id || a.lessons.position - b.lessons.position)
        .map((x) => ({ id: x.lesson_id, title: x.lessons.title, course_id: x.lessons.course_id, completed: x.completed, completed_at: x.completed_at, time_spent: x.time_spent, updated_at: x.updated_at }));
      return {
        user: { id: p.id, name: p.name, email: p.email, role: isAdm ? "admin" : "student", created_at: p.created_at, last_login: p.last_login },
        total_time: allActs.reduce((s, a) => s + a.seconds, 0), courses, lessons, activity,
      };
    }
    if ((m = route.match(/^DELETE \/users\/([0-9a-f-]{36})$/))) { must(await sb.rpc("admin_delete_user", { p_user: m[1] })); return { ok: true }; }

    fail("Not found.", 404);
  }

  window.DI_BACKEND = { student, admin };
})();
