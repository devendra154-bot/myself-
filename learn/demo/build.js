// Packs the demo into one self-contained file: node demo/build.js  ->  demo/index.html
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const css = read("public/assets/style.css") + "\n" + read("admin/admin.css").replace("body{display:block}", "") + `
.demo-note{background:#fef3c7;color:#78350f;font-size:.82rem;text-align:center;padding:6px 12px}
.demo-note a{color:#92400e;font-weight:600}
.linkish{background:none;border:0;color:#92400e;font:inherit;font-weight:600;text-decoration:underline;cursor:pointer}
.cover-badge{font-weight:800;letter-spacing:1px;color:#fff;font-size:clamp(1.2rem,3vw,2rem);text-shadow:0 4px 14px rgba(0,0,0,.3)}
.thumb-sm .cover-badge{font-size:.62rem;letter-spacing:0}
.thumb-sm img{width:100%;height:100%;object-fit:cover;border-radius:6px}
.rowlink{cursor:pointer}
.modal{position:fixed;inset:0;background:rgba(13,10,43,.55);display:flex;align-items:center;justify-content:center;z-index:200;padding:20px}
.modal .card{max-width:420px;width:100%}
.shell{min-height:100vh}
`;
const video = "data:video/mp4;base64," + fs.readFileSync(path.join(__dirname, "demo-video.mp4")).toString("base64");
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dev Inventor – Learning Platform (demo)</title>
<style>
${css}
</style>
</head>
<body>
<div id="app"><p style="padding:40px;text-align:center">Loading Dev Inventor…</p></div>
<script>window.DEMO_VIDEO = ${JSON.stringify(video)};</script>
<script>
${fs.readFileSync(path.join(__dirname, "app.js"), "utf8")}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, "index.html"), html);
console.log("demo/index.html", Math.round(html.length / 1024), "KB");
