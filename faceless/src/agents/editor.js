// Srinu (Editor): cards + slow zoom + transitions + voice + whoosh SFX + music bed -> final MP4 (ffmpeg only).
const fs = require("fs");
const path = require("path");
const { ROOT, run, duration } = require("../util");

const TRANSITIONS = ["slideup", "smoothleft", "fade", "circleopen", "slideleft", "radial", "smoothup"];
const SFX = path.join(ROOT, "assets", "sfx");
const MUSIC = path.join(ROOT, "assets", "music");

// Placeholder SFX/music made with ffmpeg the first time. Drop real files in assets/sfx (whoosh.*, pop.*)
// and assets/music (any .mp3) to replace them; real recordings sound much better.
async function ensureAssets() {
  fs.mkdirSync(SFX, { recursive: true });
  fs.mkdirSync(MUSIC, { recursive: true });
  const has = (dir, name) => fs.readdirSync(dir).find((f) => f.startsWith(name + "."));
  if (!has(SFX, "whoosh")) {
    await run("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=d=0.55:c=pink:a=0.9", "-af",
      "highpass=f=500,lowpass=f=5000,afade=t=in:d=0.3:curve=exp,afade=t=out:st=0.3:d=0.25,volume=1.6", path.join(SFX, "whoosh.wav")]);
  }
  if (!has(SFX, "pop")) {
    await run("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", "sine=f=660:d=0.18", "-f", "lavfi", "-i", "sine=f=990:d=0.18",
      "-filter_complex", "[0][1]amix=inputs=2,afade=t=out:st=0.02:d=0.16:curve=exp,volume=2", path.join(SFX, "pop.wav")]);
  }
  const tracks = fs.readdirSync(MUSIC).filter((f) => /\.(mp3|wav|m4a)$/i.test(f));
  if (!tracks.length) {
    // soft A-minor pad, 32 s, loops cleanly
    const notes = [110, 220, 261.63, 329.63, 440];
    const inputs = notes.flatMap((f) => ["-f", "lavfi", "-i", `sine=f=${f}:d=32`]);
    await run("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex",
      `amix=inputs=${notes.length},tremolo=f=0.25:d=0.5,lowpass=f=1200,afade=t=in:d=2,afade=t=out:st=30:d=2,volume=3`, path.join(MUSIC, "_generated_pad.wav")]);
    tracks.push("_generated_pad.wav");
  }
  const real = tracks.filter((t) => !t.startsWith("_generated"));
  const pick = (real.length ? real : tracks)[Math.floor(Math.random() * (real.length || tracks.length))];
  return { whoosh: path.join(SFX, has(SFX, "whoosh")), pop: path.join(SFX, has(SFX, "pop")), music: path.join(MUSIC, pick) };
}

async function edit({ config, images, voices, dir, progress }) {
  const { width: W, height: H, fps, transition: T, musicVolume, sfxVolume } = config.editor;
  const assets = await ensureAssets();
  progress(0.1);

  const gap = 0.25; // breath after each line
  const d = voices.map((v) => v.seconds + gap);
  const total = d.reduce((a, b) => a + b, 0) + T;
  const offsets = d.reduce((acc, x, i) => (acc.push((acc[i - 1] ?? 0) + x), acc), []).slice(0, -1); // cut times

  const args = ["-y", "-v", "error"];
  // inputs 0..n-1: images
  images.forEach((img, i) => args.push("-loop", "1", "-framerate", String(fps), "-t", (d[i] + T).toFixed(3), "-i", img));
  const n = images.length;
  // inputs n..2n-1: voices
  voices.forEach((v) => args.push("-i", v.file));
  // sfx + music
  const iWhoosh = 2 * n, iPop = 2 * n + 1, iMusic = 2 * n + 2;
  args.push("-i", assets.whoosh, "-i", assets.pop, "-stream_loop", "-1", "-i", assets.music);

  const f = [];
  // slow push-in on every card
  images.forEach((_, i) => {
    const L = d[i] + T;
    f.push(`[${i}:v]scale=w='${W}*(1+0.07*t/${L.toFixed(3)})':h=-2:eval=frame,crop=${W}:${H},setsar=1,fps=${fps},format=yuv420p[v${i}]`);
  });
  // transitions between cards
  let last = "v0";
  offsets.forEach((off, k) => {
    const out = k === offsets.length - 1 ? "vout" : `x${k}`;
    f.push(`[${last}][v${k + 1}]xfade=transition=${TRANSITIONS[k % TRANSITIONS.length]}:duration=${T}:offset=${off.toFixed(3)}[${out}]`);
    last = out;
  });
  if (n === 1) f.push(`[v0]null[vout]`);

  // voice track: each line padded to its slot, then joined
  voices.forEach((_, i) => f.push(`[${n + i}:a]apad=whole_dur=${d[i].toFixed(3)}[a${i}]`));
  f.push(`${voices.map((_, i) => `[a${i}]`).join("")}concat=n=${n}:v=0:a=1,apad=whole_dur=${total.toFixed(3)}[voice]`);

  // a whoosh on every cut, a pop on the hook
  const cuts = offsets.map((o) => Math.max(0, o - 0.15));
  f.push(`[${iWhoosh}:a]asplit=${Math.max(cuts.length, 1)}${cuts.map((_, k) => `[w${k}]`).join("") || "[w0]"}`);
  cuts.forEach((c, k) => f.push(`[w${k}]adelay=${Math.round(c * 1000)}:all=1[wd${k}]`));
  f.push(`[${iPop}:a]adelay=50:all=1[pop]`);
  f.push(`${cuts.map((_, k) => `[wd${k}]`).join("")}[pop]amix=inputs=${cuts.length + 1}:normalize=0,volume=${sfxVolume}[sfx]`);

  // music under the voice, ducked while the voice talks
  f.push(`[${iMusic}:a]atrim=0:${total.toFixed(3)},volume=${musicVolume},afade=t=in:d=1,afade=t=out:st=${(total - 1.5).toFixed(3)}:d=1.5[music]`);
  f.push(`[voice]asplit=2[voiceA][voiceK]`);
  f.push(`[music][voiceK]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[ducked]`);
  f.push(`[voiceA][sfx][ducked]amix=inputs=3:normalize=0,alimiter=limit=0.95[aout]`);

  const out = path.join(dir, "final.mp4");
  args.push("-filter_complex", f.join(";"), "-map", "[vout]", "-map", "[aout]",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(fps),
    "-c:a", "aac", "-b:a", "192k", "-t", total.toFixed(3), "-movflags", "+faststart", out);
  await run("ffmpeg", args);
  progress(1);
  return { file: out, seconds: await duration(out) };
}

module.exports = { edit };
