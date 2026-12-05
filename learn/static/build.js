// Builds the free GitHub Pages version of Dev Inventor into ../../learning/
//   node learn/static/build.js
// Same pages as the Node app (learn/public + learn/admin), but data lives in Supabase.
const fs = require("node:fs");
const path = require("node:path");
const LEARN = path.join(__dirname, "..");
const OUT = process.env.OUT_DIR || path.join(LEARN, "..", "learning");

const copyDir = (from, to, filter = () => true) => {
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, f.name), b = path.join(to, f.name);
    if (f.isDirectory()) copyDir(a, b, filter);
    else if (filter(f.name)) fs.copyFileSync(a, b);
  }
};

// keep the owner's config.js if it already exists
const cfgFile = path.join(OUT, "config.js");
const oldCfg = fs.existsSync(cfgFile) ? fs.readFileSync(cfgFile, "utf8") : null;
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(LEARN, "public"), OUT);
copyDir(path.join(LEARN, "admin"), path.join(OUT, "admin"));
fs.copyFileSync(path.join(__dirname, "supabase-backend.js"), path.join(OUT, "assets", "supabase-backend.js"));
fs.copyFileSync(path.join(__dirname, "vendor", "supabase-2.119.2.js"), path.join(OUT, "assets", "supabase.js"));
fs.copyFileSync(path.join(__dirname, "vendor", "supabase-LICENSE.txt"), path.join(OUT, "assets", "supabase-LICENSE.txt"));
fs.writeFileSync(cfgFile, oldCfg || `// Dev Inventor – Supabase connection (free plan). These two values are public by design.
// Supabase dashboard → Project Settings → API (or "Connect"): copy the Project URL and the anon / publishable key.
window.DEVINVENTOR_SUPABASE = {
  url: "",      // e.g. "https://abcdefgh.supabase.co"
  anonKey: "",  // e.g. "eyJhbGciOi..." or "sb_publishable_..."
};
`);

// Load Supabase + the adapter before the page scripts.
const inject = (file, prefix) => {
  let s = fs.readFileSync(file, "utf8");
  const tags = `<script src="${prefix}assets/supabase.js"></script>\n<script src="${prefix}config.js"></script>\n<script src="${prefix}assets/supabase-backend.js"></script>\n`;
  const anchor = s.includes(`<script src="${prefix}assets/common.js"></script>`) ? `<script src="${prefix}assets/common.js"></script>` : '<script src="admin.js"></script>';
  if (!s.includes(anchor)) throw new Error("no script anchor in " + file);
  s = s.replace(anchor, tags + anchor);
  fs.writeFileSync(file, s);
};
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".html")) inject(path.join(OUT, f), "");
inject(path.join(OUT, "admin", "index.html"), "../");
fs.writeFileSync(path.join(OUT, "README.md"), "Built from `learn/` by `node learn/static/build.js` – edit the files in `learn/`, not here (except `config.js`).\n");
console.log("built", OUT);
