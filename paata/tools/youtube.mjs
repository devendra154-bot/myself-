// Chart songs whose full audio the music labels have put on YouTube. These are YouTube's "Topic" uploads, which show the
// still album cover and no video. They play in YouTube's own player.
import { songKey } from "../js/telugu.js";
// Language, song, film, upload
export const KNOWN = [
  ["Telugu", "Rendu Hrudayalu", "SPIRIT", "M8sADD-bLAU"], ["Telugu", "Chuttamalle", "Devara", "nZiJTYiujUs"], ["Telugu", "Hukum", "Jailer", "-VTMDrY-e4Y"],
  ["Telugu", "Yenti Yenti", "Geetha Govindam", "7Qv4zAu_4vU"], ["Telugu", "Veera Veera", "OM", "ebrQN6zFBzU"], ["Telugu", "Veera Veera", "O.M", "ebrQN6zFBzU"],
  ["Tamil", "Veezha Veera", "OM", "wkz07LzGpcY"], ["Tamil", "Veezha Veera", "O.M", "wkz07LzGpcY"], ["Tamil", "Vellichudare", "Irandu Vaanam", "8tn3zoWnx7A"],
  ["Tamil", "Hukum - Thalaivar Alappara", "Jailer", "DsjRNPrvq6U"], ["Tamil", "Hukum Reloaded", "Jailer 2", "pl83FDSUto8"], ["Tamil", "Kissik", "Pushpa 2", "mQ3ItQjX4RM"],
  ["Tamil", "Vaseegara", "Minnalae", "PYgcJpC6WAQ"], ["Tamil", "Munbe Vaa", "Sillunu Oru Kadhal", "zVyo8I1Fe-c"],
  ["Telugu", "Maate Vinadhuga", "Taxiwaala", "g3tDx7Jud3E"], ["Telugu", "Naa Favourite Naa Pellam", "Janaka Ayithe Ganaka", "-kk5pSIYZt8"], ["Telugu", "Yedurangula Vaana", "18 Pages", "edM6cG9UdbU"],
  ["Telugu", "Boom Boom", "Dude", "_0YWdTIu3Ds"], ["Telugu", "Arerey Manasa", "Falaknuma Das", "pb1NL71uFBs"], ["Telugu", "Okkasari Cheppaleva", "Nuvvu Naaku Nachchav", "oWwMnVbrXr0"], ["Telugu", "Aaya Sher", "The Paradise", "lbEtG0ZjyJA"],
  ["Tamil", "Kutti Story", "Master", "NtyrdMgSRKY"], ["Tamil", "Thaensudare", "Lover", "cMg5-ixKzsI"], ["Tamil", "Pavazha Malli", "Think Indie", "tOaizzQG8Cw"], ["Tamil", "Oorum Blood", "Dude", "KmQiD0g6lZE"],
  ["Tamil", "Alaakaa Loova", "OM", "sVgnd4w315g"], ["Tamil", "Alaakaa Loova", "O.M", "sVgnd4w315g"], ["Tamil", "Aanandha Yaazhai", "Thangameenkal", "ff9Q9Nsu-Tc"],
];
// Only an audio upload that other sites may play is kept
export const audioOnly = (status, d) => status === 200 && / - Topic$/.test(d?.author_name || "");
async function check(yt) {
  try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + yt)}`, { signal: AbortSignal.timeout(10000) }); if (r.status >= 500 || r.status === 429) return true; return audioOnly(r.status, r.ok ? await r.json() : null); } catch { return true; } // no answer today, so keep it
}
export async function youtube() {
  const ok = await Promise.all(KNOWN.map((k) => check(k[3]))), out = {};
  KNOWN.forEach(([genre, title, film, yt], i) => { if (ok[i]) out[songKey({ genre, title, film })] = yt; else console.log("no longer plays:", title); });
  console.log(Object.keys(out).length, "full songs on YouTube"); return out;
}
