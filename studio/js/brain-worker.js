// The agent's writer: a small open language model that runs on this computer. Nothing typed here leaves it.
// The library (Transformers.js, Apache-2.0) is fetched only when this writer is used.
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js";
const MODEL = "onnx-community/Qwen2.5-1.5B-Instruct"; // Apache-2.0
let gen, TextStreamer;
async function load() {
  // Checked before the download: without a graphics card this model does not fit in a browser tab, and smaller ones write badly.
  const a = await navigator.gpu?.requestAdapter().catch(() => null);
  if (!a?.features.has("shader-f16")) throw new Error("The smart writer needs a graphics card that this browser can use. Use the quick writer on this device.");
  const lib = await import(LIB).catch(() => { throw new Error("The writing model did not download. Check your connection and try again, or use the quick writer."); });
  TextStreamer = lib.TextStreamer; lib.env.allowLocalModels = true; lib.env.localModelPath = new URL("../models/", import.meta.url).href; // model files placed in studio/models/ are used first
  const seen = {};
  const progress_callback = (p) => { if (p.status === "progress" && p.total > 1e6) { seen[p.file] = [p.loaded, p.total]; const v = Object.values(seen); postMessage({ progress: v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0), mb: Math.round(v.reduce((a, x) => a + x[1], 0) / 1e6) }); } };
  return lib.pipeline("text-generation", MODEL, { dtype: "q4f16", device: "webgpu", progress_callback });
}
onmessage = async ({ data }) => {
  try {
    gen ||= load().catch((e) => { gen = null; throw e; });
    const g = await gen; if (data.load) return postMessage({ id: data.id, text: "ready" });
    const streamer = new TextStreamer(g.tokenizer, { skip_prompt: true, skip_special_tokens: true, callback_function: (t) => postMessage({ id: data.id, part: t }) });
    const r = await g([{ role: "system", content: "You write short spoken scripts for presenter videos. Use plain, friendly, correct words. Output only what is asked, with no notes." }, { role: "user", content: data.prompt }], { max_new_tokens: data.max || 400, do_sample: !!data.sample, temperature: 0.7, top_p: 0.9, repetition_penalty: 1.08, streamer });
    postMessage({ id: data.id, text: r[0].generated_text.at(-1).content });
  } catch (e) { postMessage({ id: data.id, error: /fetch|network|load file|locate/i.test(e.message) ? "The writing model did not download. Check your connection and try again, or use the quick writer." : /memory|alloc|abort/i.test(e.message) ? "This device doesn't have enough memory for the writing model. Use the quick writer." : e.message }); }
};
