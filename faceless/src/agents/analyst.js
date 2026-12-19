// Teja (Analyst): reads views/likes for everything published and shows what works best.
const { readJSON } = require("../util");
const { HISTORY } = require("./scout");
const { youtubeToken, GRAPH } = require("./publisher");

async function stats() {
  const history = readJSON(HISTORY, []);
  const yt = history.filter((h) => h.youtube?.id);
  const ig = history.filter((h) => h.instagram?.id);
  const rows = [];

  if (yt.length && process.env.YT_REFRESH_TOKEN) {
    const token = await youtubeToken();
    for (let i = 0; i < yt.length; i += 50) {
      const ids = yt.slice(i, i + 50).map((h) => h.youtube.id).join(",");
      const data = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids}`, { headers: { authorization: `Bearer ${token}` } })).json();
      for (const v of data.items || []) {
        const h = yt.find((x) => x.youtube.id === v.id);
        rows.push({ where: "YouTube", topic: h.topic, views: +v.statistics.viewCount || 0, likes: +v.statistics.likeCount || 0, comments: +v.statistics.commentCount || 0 });
      }
    }
  }
  if (ig.length && process.env.IG_ACCESS_TOKEN) {
    for (const h of ig) {
      const m = await (await fetch(`${GRAPH}/${h.instagram.id}/insights?metric=views,likes,comments&access_token=${process.env.IG_ACCESS_TOKEN}`)).json();
      const val = (name) => m.data?.find((d) => d.name === name)?.values?.[0]?.value || 0;
      rows.push({ where: "Instagram", topic: h.topic, views: val("views"), likes: val("likes"), comments: val("comments") });
    }
  }
  rows.sort((a, b) => b.views - a.views);
  return { made: history.length, rows };
}

module.exports = { stats };
