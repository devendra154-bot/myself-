import { test, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.SARVAM_API_KEY = "test-sarvam";
process.env.ELEVENLABS_API_KEY = "test-eleven";
process.env.HOURLY_LIMIT = "0";

const { createApp } = await import("../src/app.js");
const { joinWavs } = await import("../src/providers.js");
const { config } = await import("../src/config.js");

const realFetch = globalThis.fetch;
const calls = [];
let reply = null; // (url, init) => Response for provider calls

function wav(samples) {
  const data = Buffer.alloc(samples * 2, 1), h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24);
  h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

let server, base;
before(async () => {
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith("https://api.sarvam.ai") || u.startsWith("https://api.elevenlabs.io")) { calls.push({ url: u, init }); return reply(u, init); }
    return realFetch(url, init);
  };
  server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); globalThis.fetch = realFetch; });

const post = (path, json, headers = {}) => realFetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(json) });

test("info lists providers and languages without exposing keys", async () => {
  const data = await (await realFetch(`${base}/api/info`)).json();
  assert.deepEqual(data.providers, { sarvam: true, elevenlabs: true });
  assert.ok(data.languages.some((l) => l.code === "te"));
  assert.ok(!JSON.stringify(data).includes("test-sarvam"));
});

test("Sarvam TTS returns one WAV built from all chunks", async () => {
  calls.length = 0;
  reply = () => Response.json({ audios: [wav(10).toString("base64"), wav(20).toString("base64")] });
  const res = await post("/api/tts", { text: "నమస్తే", language: "te", voice: "kavya", provider: "sarvam", speed: 1.2 });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/wav");
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.length, 44 + 60);
  assert.equal(buf.readUInt32LE(40), 60);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.target_language_code, "te-IN");
  assert.equal(sent.speaker, "kavya");
  assert.equal(sent.pace, 1.2);
  assert.equal(calls[0].init.headers["api-subscription-key"], "test-sarvam");
});

test("unknown Sarvam voice falls back to a valid one", async () => {
  calls.length = 0;
  reply = () => Response.json({ audios: [wav(4).toString("base64")] });
  await post("/api/tts", { text: "hi", language: "en", voice: "<bad>", provider: "sarvam" });
  assert.equal(JSON.parse(calls[0].init.body).speaker, "priya");
});

test("ElevenLabs TTS returns mp3 and sends the voice id", async () => {
  calls.length = 0;
  reply = () => new Response(Buffer.from("ID3fake"), { headers: { "content-type": "audio/mpeg" } });
  const res = await post("/api/tts", { text: "Hello", language: "en", voice: "abc123", provider: "elevenlabs" });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/mpeg");
  assert.match(calls[0].url, /\/v1\/text-to-speech\/abc123\?/);
  assert.equal(calls[0].init.headers["xi-api-key"], "test-eleven");
});

test("input is checked before any credits are spent", async () => {
  calls.length = 0;
  assert.equal((await post("/api/tts", { text: "", language: "te" })).status, 400);
  assert.equal((await post("/api/tts", { text: "x".repeat(2501), language: "te" })).status, 400);
  assert.equal((await post("/api/tts", { text: "x", language: "zz" })).status, 400);
  assert.equal(calls.length, 0);
});

test("no-credit errors become a clear message", async () => {
  reply = () => Response.json({ error: { message: "No credits available." } }, { status: 402 });
  const res = await post("/api/tts", { text: "hi", language: "te", provider: "sarvam" });
  assert.equal(res.status, 402);
  assert.match((await res.json()).error, /no credits/i);
});

test("speech to text forwards the audio to Sarvam", async () => {
  calls.length = 0;
  reply = () => Response.json({ transcript: " హలో ", language_code: "te-IN" });
  const form = new FormData();
  form.append("audio", new Blob([Buffer.from("fakeaudio")], { type: "audio/webm" }), "a.webm");
  form.append("provider", "sarvam");
  const data = await (await realFetch(`${base}/api/stt`, { method: "POST", body: form })).json();
  assert.deepEqual(data, { text: "హలో", language: "te" });
  const sent = calls[0].init.body;
  assert.equal(sent.get("language_code"), "unknown");
  assert.equal(sent.get("model"), "saaras:v4");
});

test("voice cloning needs consent and a sample", async () => {
  calls.length = 0;
  const form = new FormData();
  form.append("name", "Me");
  form.append("samples", new Blob([Buffer.from("x")], { type: "audio/mpeg" }), "s.mp3");
  assert.equal((await realFetch(`${base}/api/clone`, { method: "POST", body: form })).status, 400);
  assert.equal(calls.length, 0);

  reply = () => Response.json({ voice_id: "v_new" });
  form.append("consent", "yes");
  const data = await (await realFetch(`${base}/api/clone`, { method: "POST", body: form })).json();
  assert.deepEqual(data, { id: "v_new", name: "Me" });
  assert.match(calls[0].url, /\/v1\/voices\/add$/);
});

test("translate calls Sarvam with auto-detect", async () => {
  calls.length = 0;
  reply = () => Response.json({ translated_text: "స్వాగతం", source_language_code: "en-IN" });
  const data = await (await post("/api/translate", { text: "Welcome", target: "te" })).json();
  assert.equal(data.text, "స్వాగతం");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.source_language_code, "auto");
  assert.equal(sent.target_language_code, "te-IN");
});

test("access code protects paid endpoints", async () => {
  config.accessCode = "secret1";
  try {
    assert.equal((await post("/api/tts", { text: "hi", language: "te" })).status, 401);
    reply = () => Response.json({ audios: [wav(2).toString("base64")] });
    assert.equal((await post("/api/tts", { text: "hi", language: "te" }, { "x-access-code": "secret1" })).status, 200);
    assert.equal((await realFetch(`${base}/api/info`)).status, 200);
  } finally { config.accessCode = ""; }
});

test("joinWavs keeps a single file as is", () => {
  const one = wav(5);
  assert.equal(joinWavs([one]), one);
});
