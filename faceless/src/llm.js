// One small function that talks to whichever LLM is configured.
// gemini  : free tier API key from https://aistudio.google.com/apikey  (GEMINI_API_KEY)
// ollama  : fully local and free, e.g. `ollama pull llama3.1`          (OLLAMA_URL optional)
// anthropic: Claude API key                                             (ANTHROPIC_API_KEY)
async function ask(cfg, prompt) {
  const provider = cfg.provider;
  if (provider === "gemini") {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY is not set in faceless/.env");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent?key=${key}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.9 } }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Gemini: ${data.error?.message || res.status}`);
    return data.candidates[0].content.parts.map((p) => p.text).join("");
  }
  if (provider === "ollama") {
    const base = process.env.OLLAMA_URL || "http://localhost:11434";
    const res = await fetch(`${base}/api/generate`, {
      method: "POST",
      body: JSON.stringify({ model: cfg.model, prompt, format: "json", stream: false }),
    });
    if (!res.ok) throw new Error(`Ollama: ${res.status}`);
    return (await res.json()).response;
  }
  if (provider === "anthropic") {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("ANTHROPIC_API_KEY is not set in faceless/.env");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: cfg.model, max_tokens: 4000, messages: [{ role: "user", content: prompt + "\n\nReply with the JSON only." }] }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Anthropic: ${data.error?.message || res.status}`);
    return data.content.map((c) => c.text || "").join("");
  }
  throw new Error(`Unknown writer.provider "${provider}" (use gemini, ollama or anthropic)`);
}

function parseJSON(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return JSON.parse(text.slice(start, end + 1));
}

module.exports = { ask, parseJSON };
