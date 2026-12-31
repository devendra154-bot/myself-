// File names, types and sizes. Everything from the other device goes through here before it is used.

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
// Control characters, and invisible characters that can make a name read backwards or hide its ending.
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\ufff9-\ufffb]/g;
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

export const MAX_NAME = 120;

/** "photo.jpg" -> ["photo", ".jpg"] */
export function splitName(name) {
  const dot = name.lastIndexOf('.');
  const hasEnding = dot > 0 && dot < name.length - 1 && name.length - dot <= 16;
  return hasEnding ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
}

export function sanitizeName(raw) {
  if (typeof raw !== 'string') return 'file';
  const clean = raw
    .slice(0, 4096)
    .split(/[/\\]/)
    .pop()
    .replace(LONE_SURROGATE, '')
    .replace(INVISIBLE, '')
    .normalize('NFC')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '');
  if (!clean) return 'file';
  const [start, ending] = splitName(clean);
  const stem = RESERVED.test(start.split('.')[0].trim()) ? `_${start}` : start;
  const short = [...stem].slice(0, MAX_NAME - [...ending].length).join('').trimEnd();
  return (short || 'file') + ending;
}

export function sanitizeType(raw) {
  const valid = typeof raw === 'string' && raw.length <= 100 && /^[a-z0-9][\w.+-]*\/[a-z0-9][\w.+-]*$/i.test(raw);
  return valid ? raw.toLowerCase() : 'application/octet-stream';
}

/** "photo.jpg" becomes "photo (1).jpg" when the name is taken. `isTaken` may be async. */
export async function freeName(name, isTaken) {
  if (!(await isTaken(name))) return name;
  const [stem, ending] = splitName(name);
  for (let n = 1; ; n += 1) {
    const next = `${stem} (${n})${ending}`;
    if (!(await isTaken(next))) return next;
  }
}

export function formatSize(bytes) {
  if (bytes < 1000) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

export const countFiles = (n) => (n === 1 ? '1 file' : `${n} files`);

/** A short label for a file card: "JPG", "PDF" or "FILE". */
export function shortType(name) {
  const ending = splitName(name)[1].slice(1);
  return ending && ending.length <= 5 ? ending.toUpperCase() : 'FILE';
}
