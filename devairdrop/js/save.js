// Saving received files. Files are only ever saved or shared when the person asks, and never opened.

import { freeName } from './names.js';

export const isTouch = () => navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;

export function canShare(files) {
  try {
    return isTouch() && typeof navigator.share === 'function' && Boolean(navigator.canShare?.({ files }));
  } catch {
    return false;
  }
}

export function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 600_000);
}

/** 'shared', 'cancelled' or 'failed' */
export async function share(files) {
  try {
    await navigator.share({ files });
    return 'shared';
  } catch (error) {
    return error?.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

async function isTaken(folder, name) {
  try {
    await folder.getFileHandle(name);
    return true;
  } catch (error) {
    if (error?.name === 'NotFoundError') return false;
    if (error?.name === 'TypeMismatchError') return true; // A folder has this name.
    throw error;
  }
}

/** Writes one file into the folder under a free name, so nothing is ever overwritten. */
export async function writeInto(folder, file) {
  const name = await freeName(file.name, (candidate) => isTaken(folder, candidate));
  const handle = await folder.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  try {
    await stream.write(file);
    await stream.close();
  } catch (error) {
    await stream.abort?.().catch(() => {});
    throw error;
  }
}

/** Returns { how: 'folder' | 'shared' | 'downloads' | 'cancelled', saved: files that are safe now, folder? }. */
export async function saveAll(files) {
  if (typeof window.showDirectoryPicker === 'function') {
    let folder;
    try {
      folder = await window.showDirectoryPicker({ id: 'devairdrop', mode: 'readwrite' });
    } catch (error) {
      if (error?.name === 'AbortError') return { how: 'cancelled', saved: [] };
    }
    if (folder) {
      const saved = [];
      for (const file of files) {
        try {
          await writeInto(folder, file);
          saved.push(file);
        } catch { /* Counted as not saved. */ }
      }
      return { how: 'folder', saved, folder: folder.name };
    }
  } else if (canShare(files)) {
    const result = await share(files);
    if (result === 'cancelled') return { how: 'cancelled', saved: [] };
    if (result === 'shared') return { how: 'shared', saved: files };
  }
  for (const file of files) {
    download(file);
    await new Promise((resolve) => { setTimeout(resolve, 400); }); // Browsers skip downloads that start all at once.
  }
  return { how: 'downloads', saved: files };
}
