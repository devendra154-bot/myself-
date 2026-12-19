// Lakshmi (Packager): writes title/description/hashtags and uploads to YouTube Shorts and Instagram Reels.
// Both uploads use the official APIs with your own tokens in faceless/.env (see README "Publishing").
const fs = require("fs");
const path = require("path");

function packageMeta({ config, script, dir }) {
  const tags = [...new Set(["#shorts", ...(script.hashtags || [])].map((t) => (t.startsWith("#") ? t : `#${t}`)))].slice(0, 15);
  const meta = {
    title: script.title.slice(0, 95),
    description: `${script.description || ""}\n\n${tags.join(" ")}`.trim(),
    instagramCaption: `${script.title}\n\n${script.description || ""}\n\n${config.channel.cta}\n\n${tags.join(" ")}`.trim(),
    hashtags: tags,
    narration: script.scenes.map((s) => s.say).join("\n"),
  };
  fs.writeFileSync(path.join(dir, "metadata.json"), JSON.stringify(meta, null, 2));
  fs.writeFileSync(path.join(dir, "caption.txt"), meta.instagramCaption);
  return meta;
}

// ---------- YouTube ----------
async function youtubeToken() {
  const { YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN } = process.env;
  if (!YT_CLIENT_ID || !YT_CLIENT_SECRET || !YT_REFRESH_TOKEN) throw new Error("YouTube is not connected: run `npm run youtube-auth` first");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: YT_CLIENT_ID, client_secret: YT_CLIENT_SECRET, refresh_token: YT_REFRESH_TOKEN, grant_type: "refresh_token" }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`YouTube token: ${data.error_description || data.error}`);
  return data.access_token;
}

async function uploadYouTube({ file, thumbnail, meta, privacy }) {
  const token = await youtubeToken();
  const size = fs.statSync(file).size;
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-upload-content-type": "video/mp4", "x-upload-content-length": String(size) },
    body: JSON.stringify({
      snippet: { title: meta.title, description: meta.description, tags: meta.hashtags.map((t) => t.slice(1)), categoryId: "27" },
      status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
    }),
  });
  if (!init.ok) throw new Error(`YouTube upload start: ${init.status} ${(await init.text()).slice(0, 300)}`);
  const put = await fetch(init.headers.get("location"), { method: "PUT", headers: { "content-type": "video/mp4" }, body: fs.readFileSync(file) });
  const video = await put.json();
  if (!put.ok) throw new Error(`YouTube upload: ${video.error?.message || put.status}`);
  // Custom thumbnails need a verified channel; a failure here doesn't fail the upload.
  await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${video.id}`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "image/png" }, body: fs.readFileSync(thumbnail),
  }).catch(() => {});
  return { id: video.id, url: `https://youtube.com/shorts/${video.id}` };
}

// ---------- Instagram (Reels via the Instagram Graph API, resumable upload: no public hosting needed) ----------
const GRAPH = "https://graph.facebook.com/v21.0";

async function uploadInstagram({ file, meta }) {
  const { IG_USER_ID, IG_ACCESS_TOKEN } = process.env;
  if (!IG_USER_ID || !IG_ACCESS_TOKEN) throw new Error("Instagram is not connected: set IG_USER_ID and IG_ACCESS_TOKEN in .env");
  const q = new URLSearchParams({ media_type: "REELS", upload_type: "resumable", caption: meta.instagramCaption, share_to_feed: "true", access_token: IG_ACCESS_TOKEN });
  const c = await (await fetch(`${GRAPH}/${IG_USER_ID}/media?${q}`, { method: "POST" })).json();
  if (!c.id) throw new Error(`Instagram container: ${c.error?.message || JSON.stringify(c)}`);

  const bytes = fs.readFileSync(file);
  const up = await fetch(c.uri, { method: "POST", headers: { authorization: `OAuth ${IG_ACCESS_TOKEN}`, offset: "0", file_size: String(bytes.length) }, body: bytes });
  if (!up.ok) throw new Error(`Instagram upload: ${up.status} ${(await up.text()).slice(0, 200)}`);

  for (let i = 0; i < 60; i++) {
    const s = await (await fetch(`${GRAPH}/${c.id}?fields=status_code,status&access_token=${IG_ACCESS_TOKEN}`)).json();
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR") throw new Error(`Instagram processing: ${s.status}`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  const pub = await (await fetch(`${GRAPH}/${IG_USER_ID}/media_publish?creation_id=${c.id}&access_token=${IG_ACCESS_TOKEN}`, { method: "POST" })).json();
  if (!pub.id) throw new Error(`Instagram publish: ${pub.error?.message || JSON.stringify(pub)}`);
  const link = await (await fetch(`${GRAPH}/${pub.id}?fields=permalink&access_token=${IG_ACCESS_TOKEN}`)).json();
  return { id: pub.id, url: link.permalink };
}

module.exports = { packageMeta, uploadYouTube, uploadInstagram, youtubeToken, GRAPH };
