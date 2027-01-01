// Bommalata studio server: serves the app and keeps your ElevenLabs key off the page.
// Run: ELEVENLABS_API_KEY=... node studio/server/server.js   (no packages to install)
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), { Readable } = require("node:stream");
const ROOT = path.resolve(__dirname, ".."), MAX = 500 * 1024 * 1024;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".webp": "image/webp", ".json": "application/json", ".md": "text/plain; charset=utf-8" };
const ID = /^[\w-]{1,64}$/;

function createServer({ key = "", api = "https://api.elevenlabs.io", fetcher = fetch } = {}) {
  const el = (p, o = {}) => fetcher(api + p, { ...o, headers: { "xi-api-key": key, ...o.headers } });
  const json = (res, code, data) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(data)); };
  const body = async (req, max) => { const a = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw Object.assign(new Error("That file is too large."), { code: 413 }); a.push(c); } return Buffer.concat(a); };
  const problem = async (r) => {
    const d = (await r.json().catch(() => ({}))).detail, s = d?.status || d?.code || "";
    if (/quota|credit/i.test(s + (d?.message || ""))) return "Your ElevenLabs credits have run out. Top up, or use a built-in voice.";
    if (r.status === 401) return "ElevenLabs did not accept the key. Check ELEVENLABS_API_KEY.";
    if (r.status === 429) return "ElevenLabs is busy. Wait a moment and try again.";
    return d?.message || (typeof d === "string" ? d : "ElevenLabs could not do that.");
  };
  const pipe = (r, res) => { res.writeHead(200, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" }); Readable.fromWeb(r.body).on("error", () => res.destroy()).pipe(res); };
  const form = async (req) => { const b = await body(req, MAX); return new Response(b, { headers: { "content-type": req.headers["content-type"] || "" } }).formData(); };
  let previews = {};

  async function route(req, res, url) {
    const p = url.pathname, post = req.method === "POST";
    if (p === "/api/status") return json(res, 200, { elevenlabs: !!key });
    if (!key) return json(res, 503, { error: "Start the server with ELEVENLABS_API_KEY to use studio voices." });
    if (p === "/api/voices") {
      const r = await el("/v1/voices"); if (!r.ok) return json(res, 502, { error: await problem(r) }); const { voices } = await r.json(); previews = Object.fromEntries(voices.map((v) => [v.voice_id, v.preview_url]));
      return json(res, 200, { voices: voices.map((v) => { const [name, ...d] = v.name.split(" - "); return { id: v.voice_id, name, desc: d.join(" - ") || v.labels?.descriptive || "", gender: v.labels?.gender, cloned: v.category === "cloned", preview: !!v.preview_url }; }) });
    }
    if (p === "/api/preview") { const u = Object.hasOwn(previews, url.searchParams.get("voice")) && previews[url.searchParams.get("voice")]; if (!u) return json(res, 404, { error: "No sample for this voice." }); const r = await fetcher(u); return r.ok ? pipe(r, res) : json(res, 502, { error: "The sample did not load." }); }
    if (p === "/api/tts" && post) {
      let q; try { q = JSON.parse(await body(req, 1e5)); } catch { return json(res, 400, { error: "Bad request." }); }
      const text = String(q.text || "").trim(); if (!text || text.length > 5000 || !ID.test(q.voice)) return json(res, 400, { error: "A scene can hold up to 5,000 characters." });
      const r = await el(`/v1/text-to-speech/${q.voice}/with-timestamps?output_format=mp3_44100_128`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, model_id: /[\u0C00-\u0DFF\u0980-\u09FF\u0A80-\u0AFF]/.test(text) ? "eleven_v3" : "eleven_multilingual_v2", voice_settings: { speed: Math.max(0.7, Math.min(1.2, Number(q.speed) || 1)) } }) });
      if (!r.ok) return json(res, 502, { error: await problem(r) });
      const d = await r.json(), a = d.alignment; return json(res, 200, { audio: d.audio_base64, chars: a ? a.characters.map((c, i) => [c, a.character_start_times_seconds[i], a.character_end_times_seconds[i]]) : null });
    }
    if (p === "/api/clone" && post) {
      const f = await form(req); if (f.get("consent") !== "yes") return json(res, 400, { error: "Confirm you have permission to use this voice." });
      const o = new FormData(); o.append("name", String(f.get("name") || "My voice").slice(0, 60)); for (const x of f.getAll("files")) o.append("files", x, x.name); const r = await el("/v1/voices/add", { method: "POST", body: o });
      return r.ok ? json(res, 200, { id: (await r.json()).voice_id }) : json(res, 502, { error: await problem(r) });
    }
    if (p === "/api/dub" && post) { const f = await form(req), o = new FormData(), x = f.get("file"); if (!x?.size) return json(res, 400, { error: "Choose a video first." }); o.append("file", x, x.name); o.append("target_lang", String(f.get("target_lang"))); o.append("source_lang", "auto"); const r = await el("/v1/dubbing", { method: "POST", body: o }); return r.ok ? json(res, 200, { id: (await r.json()).dubbing_id }) : json(res, 502, { error: await problem(r) }); }
    const m = p.match(/^\/api\/dub\/([\w-]{1,64})(?:\/([a-z]{2,3}))?$/);
    if (m) { const r = await el(`/v1/dubbing/${m[1]}${m[2] ? `/audio/${m[2]}` : ""}`); if (!r.ok) return json(res, 502, { error: await problem(r) }); if (m[2]) return pipe(r, res); const d = await r.json(); return json(res, 200, { status: d.status, error: d.error || null }); }
    json(res, 404, { error: "Not found." });
  }
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost"), host = (req.headers.host || "").replace(/:\d+$/, "");
      // Only pages served from this computer may spend the key.
      if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) return json(res, 403, { error: "Open the studio at localhost." });
      if (url.pathname.startsWith("/api/")) { const o = req.headers.origin; if ((o && o !== `http://${req.headers.host}`) || req.headers["sec-fetch-site"] === "cross-site") return json(res, 403, { error: "Blocked: request came from another site." }); return await route(req, res, url); }
      let rel; try { rel = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: "Bad address." }); }
      const file = path.resolve(ROOT, "." + (rel.endsWith("/") ? rel + "index.html" : rel));
      if (!file.startsWith(ROOT + path.sep) || file.startsWith(__dirname) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end("Not found"); }
      // Isolation lets the script writer use every processor core.
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "content-length": fs.statSync(file).size, "cross-origin-opener-policy": "same-origin", "cross-origin-embedder-policy": "require-corp", "cross-origin-resource-policy": "same-origin" }); fs.createReadStream(file).pipe(res);
    } catch (e) { if (!res.headersSent) json(res, e.code === 413 ? 413 : 502, { error: e.code === 413 ? e.message : "ElevenLabs could not be reached. Check your connection." }); else res.destroy(); }
  });
}
module.exports = { createServer };
if (require.main === module) { const port = process.env.PORT || 4600; createServer({ key: process.env.ELEVENLABS_API_KEY }).listen(port, "127.0.0.1", () => console.log(`Bommalata: http://localhost:${port}/  Studio voices: ${process.env.ELEVENLABS_API_KEY ? "on" : "off (no ELEVENLABS_API_KEY)"}`)); }
