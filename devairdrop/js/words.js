// What the main panel says and which buttons it shows, worked out from the two transfer states. Pure.

import { active } from './transfer.js';
import { countFiles, formatSize } from './names.js';

/** Which of the two transfers the main panel is about: 'out', 'in' or null. */
export function subject(out, incoming, last) {
  if (incoming.phase === 'held' || incoming.phase === 'dropped') return 'in';
  if (active(out)) return 'out';
  if (incoming.phase === 'offered') return 'in';
  if (last === 'in' && incoming.phase !== 'idle') return 'in';
  return out.phase === 'idle' ? null : 'out';
}

export function listNames(files) {
  const names = files.slice(0, 2).map((file) => file.name);
  const more = files.length - names.length;
  const text = more ? `${names.join(', ')} and ${more} more` : names.join(' and ');
  return `${text}, ${formatSize(files.reduce((sum, file) => sum + file.size, 0))}`;
}

/**
 * { other: 'laptop', self: 'phone', camera: on or off, secondsLeft }
 * Returns { title, text, note, detail, progress, buttons: ids in order }.
 */
export function panelWords(out, incoming, last, { other, self, camera, secondsLeft }) {
  const about = subject(out, incoming, last);
  const s = about === 'in' ? incoming : out;
  const many = countFiles(s.files.length);
  const one = s.files.length === 1;
  const they = one ? 'It' : 'They';
  const them = one ? 'it' : 'them';
  const fresh = {
    title: `Hand something to your ${other}`,
    text: 'Pick photos, videos or any other files.',
    buttons: ['choose'],
    canDrag: true,
  };
  const detail = s.files.length ? listNames(s.files) : '';

  if (about === 'out') {
    switch (s.phase) {
      case 'offered':
        return {
          title: `${many} ready to go`,
          text: camera
            ? `Close your hand in front of this camera to pick ${them} up. Or press Send now.`
            : `Press Send now to put ${them} on your ${other}.`,
          detail,
          note: s.reason === 'timeout' ? `Nobody dropped ${them} within 30 seconds, so ${them === 'it' ? 'it' : 'they'} came back.` : '',
          buttons: ['send', 'cancel'],
        };
      case 'held':
        return {
          title: `You are holding ${many}`,
          text: `Press Drop it here on your ${other}. If its camera is on, open your hand in front of it.`,
          detail: `${they} ${one ? 'comes' : 'come'} back here in ${secondsLeft} s.`,
          buttons: ['send', 'cancel'],
        };
      case 'dropped':
        return { title: `Sending ${many}`, text: 'Keep the page open on both devices.', detail, progress: true, buttons: ['cancel'] };
      case 'received':
        return { ...fresh, title: `${many} landed on your ${other}`, text: `${they} can be saved there now.`, chooseLabel: 'Send more files' };
      default:
        return { ...fresh, note: cancelledOut(s.reason, other) };
    }
  }

  if (about === 'in') {
    switch (s.phase) {
      case 'offered':
        return {
          title: `Your ${other} has ${many} for you`,
          text: `Press Send now on your ${other}. If its camera is on, close your hand in front of it to pick ${them} up.`,
          detail,
          note: s.reason === 'timeout' ? `Nobody dropped ${them} within 30 seconds, so ${one ? 'it' : 'they'} went back.` : '',
          buttons: [],
        };
      case 'held':
        return {
          title: `${many} in your hand`,
          text: camera
            ? `Open your hand in front of this camera to put ${them} down. Or press Drop it here.`
            : `Press Drop it here to put ${them} on this ${self}.`,
          detail,
          buttons: ['drop'],
        };
      case 'dropped':
        return { title: `${many} on the way`, text: 'Keep the page open on both devices.', detail, progress: true, buttons: [] };
      case 'received':
        return { ...fresh, title: `${many} landed`, text: `Save ${them} below. ${they} ${one ? 'stays' : 'stay'} here only until you close this page.`, chooseLabel: 'Send files back', quietChoose: true };
      default:
        return {
          ...fresh,
          note: {
            broken: 'The files did not arrive whole. Send them again.',
            space: 'There is not enough free space here for these files. Make room, or send fewer at a time.',
          }[s.reason] ?? `The files stayed on your ${other}.`,
        };
    }
  }
  return fresh;
}

function cancelledOut(reason, other) {
  switch (reason) {
    case 'unreadable':
      return 'One of the files could not be read. Choose the files again.';
    case 'changed':
      return `A different ${other} connected, so your files were not sent.`;
    case 'space':
      return `Your ${other} does not have enough free space for these files.`;
    case 'there':
      return `Your ${other} could not take the files. Send them again.`;
    default:
      return 'Cancelled. The files were not sent.';
  }
}

/** The camera could not be used. `button` is the label of the main button on screen right now, or ''. */
export function cameraWords(problem, button) {
  const again = 'then press Use hand gestures again';
  const why = {
    denied: `The camera is blocked for this page. Allow it in your browser's site settings, ${again}.`,
    none: `No camera was found. Connect one, ${again}.`,
    busy: `Another app is using the camera. Close that app, ${again}.`,
    unsupported: 'This browser cannot use the camera on this page.',
    failed: 'Reading hands did not start. Press Use hand gestures to try again.',
  }[problem];
  return button ? `${why} You can also press ${button}.` : `${why} Everything also works with buttons.`;
}

export function troubleWords({ role, status, trying, online, heard, other }) {
  if (status === 'up' || status === 'busy') return '';
  if (!online && trying > 5_000) return 'The pairing service can\'t be reached. Check the internet connection. Still trying.';
  if (trying < 15_000) return '';
  if (role === 'joiner' && !heard) {
    return `Your ${other} is not answering. Check that the page with the code is still open there. Still trying.`;
  }
  return 'No direct link yet. Put both devices on the same Wi-Fi, or connect the laptop to the phone\'s hotspot. Still trying.';
}

/** The steps for the hotspot, seen from this device. */
export function hotspotSteps(role) {
  return role === 'joiner'
    ? [
      'Turn on the hotspot in this phone\'s settings. Leave mobile data on.',
      'On your laptop, open the Wi-Fi list and choose this phone.',
      'Come back to this page on both devices. They link again by themselves.',
    ]
    : [
      'On your phone, turn on the hotspot in the settings. Leave mobile data on.',
      'On this laptop, open the Wi-Fi list and choose your phone.',
      'Come back to this page on both devices. They link again by themselves.',
    ];
}

/** What the hotspot panel says about the link. `stage` is 'before', 'switching' or 'after' the change of network. */
export function hotspotStatus(stage, trying) {
  if (stage === 'after') return 'Linked again. Choose your files and pick them up as usual, by hand or with the buttons.';
  if (stage === 'before') return 'Linked now. During the change the link breaks for a moment. That is fine: files carry on where they stopped.';
  return trying > 15_000
    ? 'Still looking for the other device. Keep both pages open. If it takes long, press Use hand gestures on both and allow the camera: some browsers only then let two devices on a hotspot find each other.'
    : 'Changing networks. Linking again.';
}
