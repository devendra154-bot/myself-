// Full Telugu songs only. Shared by the page and by tools/update-telugu.mjs.
export const playable = (s) => !!s?.id && !!s.title && s.dur >= 60 && /^https:\/\/archive\.org\/download\//.test(s.src || "");
// Songs saved by older versions: 30-second clips and YouTube videos
export const gone = (s) => !!(s?.clip || s?.yt);
