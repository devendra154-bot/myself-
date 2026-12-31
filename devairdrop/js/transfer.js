// Hold and drop, as a pure state machine. No clock, no network, no page: step(state, event) returns the next
// state and the messages to send. Each device runs one machine for sending and one for receiving.
//
//   idle -> offered -> held -> dropped -> received
//              ^--------'                  (not dropped within 30 s: back to the sender)
//   offered, held or dropped -> cancelled

export const HOLD_MS = 30_000;

export const active = ({ phase }) => phase === 'offered' || phase === 'held' || phase === 'dropped';

export const start = (side) => ({
  side,
  phase: 'idle',
  id: 0,
  files: [],
  heldAt: 0,
  wasHeld: false,
  complete: false,
  reason: '',
});

export function step(state, event) {
  const result = state.side === 'send' ? stepSend(state, event) : stepReceive(state, event);
  return result ?? { state, send: [] };
}

const to = (state, changes, ...send) => ({ state: { ...state, ...changes }, send });

const sameFiles = (a, b) => a.length === b.length
  && a.every((file, i) => file.name === b[i].name && file.size === b[i].size && file.type === b[i].type);

// Sending

const offerOf = (s) => ({ t: 'offer', id: s.id, phase: s.phase, files: s.files });

function stepSend(s, e) {
  const say = (t) => ({ t, id: s.id });
  switch (e.type) {
    case 'pick': {
      if (active(s) || !e.files.length) return null;
      const next = { ...start('send'), phase: 'offered', id: e.id, files: e.files };
      return { state: next, send: [offerOf(next)] };
    }
    case 'grab':
      return s.phase === 'offered'
        ? to(s, { phase: 'held', heldAt: e.now, wasHeld: true, reason: '' }, say('grab'))
        : null;
    case 'send-now':
      if (s.phase === 'offered') return to(s, { phase: 'dropped', wasHeld: true }, say('grab'), say('drop'));
      return s.phase === 'held' ? to(s, { phase: 'dropped' }, say('drop')) : null;
    case 'cancel':
      return active(s) ? to(s, { phase: 'cancelled', reason: e.reason ?? 'here' }, say('cancel')) : null;
    case 'tick':
      return s.phase === 'held' && e.now - s.heldAt >= HOLD_MS
        ? to(s, { phase: 'offered', reason: 'timeout' }, say('release'))
        : null;
    case 'link': // The direct link is up, for the first time or again.
      return active(s) ? to(s, {}, offerOf(s)) : null;
    case 'peer':
      return e.msg.id === s.id ? senderHears(s, e.msg) : null;
    default:
      return null;
  }
}

function senderHears(s, { t, why }) {
  // A drop can cross a timeout or a cancel on the way, so having been held once is enough.
  if (t === 'drop' && s.wasHeld && (s.phase === 'held' || s.phase === 'offered')) return to(s, { phase: 'dropped' });
  if (t === 'received' && s.wasHeld && s.phase !== 'received') return to(s, { phase: 'received', reason: '' });
  if (t === 'cancel' && active(s)) return to(s, { phase: 'cancelled', reason: why ?? 'there' });
  return null;
}

// Receiving

function stepReceive(s, e) {
  switch (e.type) {
    case 'drop':
      return s.phase === 'held' ? land(s, true) : null;
    case 'complete': // Every byte is here. The files only show up after the drop.
      if (s.complete || !active(s)) return null;
      return s.phase === 'dropped'
        ? to(s, { complete: true, phase: 'received' }, { t: 'received', id: s.id })
        : to(s, { complete: true });
    case 'cancel':
      return active(s)
        ? to(s, { phase: 'cancelled', reason: e.reason ?? 'here' }, { t: 'cancel', id: s.id, ...(e.reason === 'space' && { why: 'space' }) })
        : null;
    case 'peer-has': // After a reconnect the sender says which transfer it still has.
      return active(s) && e.out !== s.id ? to(s, { phase: 'cancelled', reason: 'there' }) : null;
    case 'peer':
      if (e.msg.t === 'offer') return receiveOffer(s, e);
      return e.msg.id === s.id ? receiverHears(s, e) : null;
    default:
      return null;
  }
}

function land(s, tellSender) {
  const send = tellSender ? [{ t: 'drop', id: s.id }] : [];
  if (s.complete) send.push({ t: 'received', id: s.id });
  return to(s, { phase: s.complete ? 'received' : 'dropped' }, ...send);
}

function receiveOffer(s, { msg, now }) {
  const known = msg.id === s.id && s.phase !== 'cancelled' && sameFiles(s.files, msg.files);
  if (!known) {
    return to(start('receive'), { id: msg.id, files: msg.files, phase: msg.phase, heldAt: now });
  }
  // The same transfer again, after a reconnect. What happened here while the link was down still counts.
  if (s.phase === 'received') return to(s, {}, { t: 'received', id: s.id });
  if (s.phase === 'dropped') return msg.phase === 'dropped' ? null : to(s, {}, { t: 'drop', id: s.id });
  if (msg.phase === 'dropped') return land(s, false);
  return to(s, { phase: msg.phase, heldAt: s.phase === 'held' ? s.heldAt : now });
}

function receiverHears(s, { msg, now }) {
  switch (msg.t) {
    case 'grab':
      return s.phase === 'offered' ? to(s, { phase: 'held', heldAt: now, reason: '' }) : null;
    case 'release':
      return s.phase === 'held' ? to(s, { phase: 'offered', reason: 'timeout' }) : null;
    case 'drop': // "Send now" on the other device.
      return s.phase === 'offered' || s.phase === 'held' ? land(s, false) : null;
    case 'cancel':
      return active(s) ? to(s, { phase: 'cancelled', reason: 'there' }) : null;
    default:
      return null;
  }
}
