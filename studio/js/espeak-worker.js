// Runs the free built-in voices (eSpeak NG, GPL-3.0, see vendor/espeak-ng) off the main thread.
import ESpeak from "../vendor/espeak-ng/espeak-ng.js";
let mod;
const compile = () => (mod ||= (async () => {
  const r = await fetch(new URL("../vendor/espeak-ng/espeak-ng.wasm", import.meta.url));
  if (!r.ok) throw new Error("The built-in voice file did not load. Check your connection and try again.");
  return WebAssembly.compile(await r.arrayBuffer());
})().catch((e) => { mod = null; throw e; }));
onmessage = async ({ data }) => {
  try {
    const wasm = await compile();
    const m = await ESpeak({
      arguments: ["-v", data.voice, "-s", String(Math.round(data.speed)), "-p", String(Math.round(data.pitch)), "-b", "1", "-w", "/o.wav", "--", data.text],
      print() {}, printErr() {},
      instantiateWasm(imports, cb) { WebAssembly.instantiate(wasm, imports).then((i) => cb(i, wasm)); return {}; },
    });
    const wav = m.FS.readFile("/o.wav").slice();
    const v = new DataView(wav.buffer); // write true sizes: eSpeak leaves placeholders when it cannot rewind
    v.setUint32(4, wav.length - 8, true); v.setUint32(40, wav.length - 44, true);
    postMessage({ id: data.id, wav: wav.buffer }, [wav.buffer]);
  } catch (e) { postMessage({ id: data.id, error: e.message || String(e) }); }
};
