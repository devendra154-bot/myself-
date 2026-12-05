# Dev Inventor – Learning Platform

Two websites in one small Node.js app:

| Website | URL (local) | Who uses it |
|---|---|---|
| **Student website** | `http://localhost:4000/` | Anyone: sign up, log in, watch courses, download source code, see progress |
| **Admin control panel** | `http://localhost:4000/admin/` | Only you: upload videos, create courses, edit everything, see every student |

Each site links to the other (footer of the student site → *Admin panel*; admin sidebar → *Open student website*).

## What students get
- Sign up / log in with name, email, password (passwords are hashed, sessions are secure cookies)
- Course catalog with search and category filter
- Lessons: uploaded video (resumes where they stopped), YouTube video, or text/notes
- Source code box with a **Copy** button and downloadable files (.zip, .ino, .py, PDF…)
- Lesson auto-completes at 90 % of the video, or "Mark as complete"
- **Dashboard**: their name, progress % per course, lessons completed, **time spent** (total, today, last 7 days chart, per course)

## What the admin gets
- Overview: students, active this week, courses, lessons, enrollments, total learning time
- Courses: create / edit / publish / draft / delete, thumbnail image
- Lessons: upload video (with upload progress bar, duration read automatically), YouTube link or text, notes, source code, many attachment files, reorder ↑↓, edit, delete
- Students: list with joined date, last login, courses, lessons done, progress %, time spent; click a student for per-course and per-lesson progress and daily activity
- Change admin password

Time spent is counted only while a lesson is open on screen and the student is active (or the video is playing). The server never accepts more time than really passed, so it can't be faked.

## Run on your computer
```bash
cd learn
npm install
ADMIN_PASSWORD='your-admin-password' npm start
```
Needs Node.js 22.13 or newer. Data (database + uploaded videos) is stored in `learn/data/`.

The admin email is **2465devendra@gmail.com** by default. Set your admin password with `ADMIN_PASSWORD` on the host (never write it in the code). If you start without `ADMIN_PASSWORD`, a random password is created and saved in `data/admin-login.txt`.

## Settings (environment variables)
| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `4000` | Student website port |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | – | Admin login created on first start |
| `ADMIN_RESET_PASSWORD` | – | Set to `1` (with `ADMIN_PASSWORD`) to reset a forgotten admin password |
| `ADMIN_PORT` | – | Run the admin panel as a **separate website** on this port (then it is not at `/admin/`) |
| `STUDENT_URL` / `ADMIN_URL` | `/` and `/admin/` | Links between the two sites when they live on different domains |
| `DATA_DIR` | `./data` | Where the database and uploads are stored (use a persistent disk) |
| `MAX_UPLOAD_MB` | `2048` | Largest file you can upload |
| `TIMEZONE` | `Asia/Kolkata` | Used for "today" and the daily chart |

## Free hosting: Supabase + GitHub Pages (recommended)
The same pages also run as a static site, with Supabase (free plan) handling logins, the database and file storage. The built site is in `../learning/` and is served at `https://<user>.github.io/<repo>/learning/` (admin: `.../learning/admin/`).

1. Create a free project at supabase.com.
2. **Authentication → Users → Add user**: `2465devendra@gmail.com`, your password, tick *Auto Confirm User*. (The password lives only in Supabase, never in this repo.)
3. **Authentication → Sign In / Providers → Email**: turn off *Confirm email* so students can log in right after signing up (optional).
4. **SQL Editor**: paste all of `supabase/schema.sql` and press *Run*. The last row should show the admin email. Running it again is safe.
5. **Project Settings → API**: copy the Project URL and the anon / publishable key into `../learning/config.js` (both are public by design).
6. Push to `main`; the Pages workflow publishes it.

Only the owner email can ever use the admin panel: database row-level security checks it for every write, a sign-up with that email is refused, and storage uploads are admin-only. Free-plan files are limited to 50 MB each, so put long videos on YouTube (Unlisted) and add them as YouTube lessons.

To rebuild `../learning/` after changing `public/` or `admin/`: `node static/build.js` (keeps your `config.js`).

## Put it online (Node server)
Any Node host with a persistent disk works:

**Render** – New → Web Service → this repo, Root directory `learn`, Build `npm ci --omit=dev`, Start `npm start`, add a Disk mounted at `/var/data` and set `DATA_DIR=/var/data`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV=production`.

**Docker / VPS** – `docker build -t devinventor-learn learn && docker run -p 4000:4000 -v di-data:/data -e ADMIN_EMAIL=... -e ADMIN_PASSWORD=... devinventor-learn`

Use HTTPS in production (Render does it for you). Videos are stored on the server disk; for hundreds of GB of video, consider uploading long videos to YouTube (unlisted) and adding them as YouTube lessons.

## Tests
```bash
npm test
```
