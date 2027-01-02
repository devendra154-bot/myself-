// Reads the title, artist, album and cover stored inside an MP3 or M4A file.
const str = (b) => { const e = b[0], d = b.subarray(1); return new TextDecoder(e === 1 ? "utf-16" : e === 2 ? "utf-16be" : e === 3 ? "utf-8" : "latin1").decode(d).replace(/\0[\s\S]*$/, "").trim(); };
const image = (b) => { const t = b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x89 && b[1] === 0x50 ? "image/png" : ""; return t ? new Blob([b], { type: t }) : null; };
export function readTags(buf) {
  const b = new Uint8Array(buf), v = new DataView(buf), out = {};
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 && (b[3] === 3 || b[3] === 4)) {
    const safe = (i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3], end = Math.min(b.length, 10 + safe(6)); let i = 10; if (b[5] & 64) i += b[3] === 4 ? safe(10) : v.getUint32(10) + 4;
    while (i + 10 < end && b[i]) {
      const id = String.fromCharCode(...b.subarray(i, i + 4)), n = b[3] === 4 ? safe(i + 4) : v.getUint32(i + 4), d = b.subarray(i + 10, i + 10 + n); i += 10 + n; if (n < 2 || i > end) break;
      if (id === "TIT2") out.title = str(d); else if (id === "TPE1") out.artist = str(d); else if (id === "TALB") out.film = str(d);
      else if (id === "APIC" && !out.pic) { for (let k = 1; k < Math.min(d.length - 4, 600); k++) if ((d[k] === 0xff && d[k + 1] === 0xd8 && d[k + 2] === 0xff) || (d[k] === 0x89 && d[k + 1] === 0x50 && d[k + 2] === 0x4e)) { out.pic = image(d.slice(k)); break; } }
    }
  } else if (String.fromCharCode(...b.subarray(4, 8)) === "ftyp") {
    const find = (name) => { const c = [...name].map((x) => x.charCodeAt(0)); for (let i = b.indexOf(c[0]); i >= 0; i = b.indexOf(c[0], i + 1)) if (b[i + 1] === c[1] && b[i + 2] === c[2] && b[i + 3] === c[3] && b[i + 8] === 0x64 && b[i + 9] === 0x61 && b[i + 10] === 0x74 && b[i + 11] === 0x61) return b.slice(i + 20, i + 4 + v.getUint32(i + 4)); };
    const t = (n) => { const d = find(n); return d && new TextDecoder().decode(d).trim(); }; out.title = t("\u00a9nam"); out.artist = t("\u00a9ART"); out.film = t("\u00a9alb"); const p = find("covr"); if (p) out.pic = image(p);
  }
  return out;
}
