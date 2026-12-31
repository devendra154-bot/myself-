// Settings you may want to change. Nothing in this file is secret:
// the publishable key is meant to be public, and all pairing messages are encrypted before they are sent.

export const config = {
  // The pairing service. If you change the address, change it in the Content-Security-Policy of index.html too.
  supabaseUrl: 'https://atwzdzfslgpnntigtjrr.supabase.co',
  supabaseKey: 'sb_publishable_x6lmFkVse8Y1J4n_Xk5zxQ_7hwHbSEv',

  // Used only to find a direct path between the two devices.
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    // A TURN server relays the (still encrypted) data when no direct path exists:
    // { urls: 'turn:turn.example.com:3478', username: 'user', credential: 'password' },
  ],
};
