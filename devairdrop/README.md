# DevAirDrop

A web page that hands photos, videos and files from a phone to a laptop, or back. Close your hand in front of one
device's camera to pick the files up, and open it in front of the other to put them down. Buttons do the same.

## Run it

There is nothing to build or install. Serve this folder with any static web server, for example:

    npx serve .

Then open the address it prints. Opening `index.html` straight from the disk does not work.

To use it with a real phone, the page must be on an **https** address, such as GitHub Pages. Browsers only allow the
camera and encryption on https or on `localhost`. All addresses in the app are relative, so a sub-path like
`/myself-/devairdrop/` is fine. The `test/` folder does not need to be published.

## How it works

- The laptop makes a random secret and shows it as a code. The secret sits after the `#` in the link, so it is never
  sent to a web server. The phone removes it from the address bar right away.
- Both pages meet on Supabase Realtime. They only exchange connection details there, sealed with AES-256-GCM.
- The files go over a direct WebRTC connection. If it breaks, it is repaired and the files go on where they stopped.
- Files that are picked start travelling in the background, but the other device lists them only after a drop. Files
  that were picked up and not dropped go back after 30 seconds.
- The camera and the hand reader load only after pressing "Use hand gestures". The video stays on the device. The hand
  reader (MediaPipe) tries to send usage reports to Google; the page's security policy blocks that, which shows up as
  a message in the browser console.

## Settings and limits

`config.js` has the pairing service and the STUN servers. Without a TURN server, some networks (often company or guest
Wi-Fi) do not allow a direct link; there is an example entry for one. If you change the pairing service, also change
its address in the `Content-Security-Policy` line of `index.html`.

One transfer is at most 300 files and 10 GB (`js/protocol.js`). Transfers above 200 MB are written to the receiving
device's disk while they arrive, in a private folder of this site (OPFS), so they don't fill the memory. Saving makes
the real copy, so a big file needs its size twice until the list is cleared or the page is closed; what a closed page
leaves behind is removed the next time DevAirDrop opens. Browsers without this storage accept up to 2 GB. The receiver
tells the sender how much room it has.

## Big files over the phone's hotspot

"Use the phone's hotspot" shows the steps: turn it on, join it from the laptop, come back. The pages link again by
themselves and a running transfer carries on where it stopped. A web page can't switch the hotspot on itself. Files go
directly between the two devices; only pairing uses a little mobile data. Some browsers hide a device's local address
until the camera is allowed, which can keep two devices on a hotspot apart; the page says so when linking takes long.

## Files

| File | What it does |
| --- | --- |
| `js/app.js` | Connects the page to everything below |
| `js/words.js` | What the main panel says in each situation |
| `js/transfer.js` | Hold and drop, as a pure state machine |
| `js/pipes.js` | Sends files in chunks, collects and checks them |
| `js/disk.js` | Keeps big transfers on the disk while they arrive |
| `js/pace.js` | Speed, time left, and when the hotspot is worth a hint |
| `js/protocol.js` | Messages and chunks between the pages, and their checks |
| `js/link.js` | Finds the other page and keeps the direct link alive |
| `js/signal.js` | Small Supabase Realtime client |
| `js/crypto.js`, `js/pairing.js`, `js/bytes.js` | The secret, the link, and sealing messages |
| `js/camera.js`, `js/gesture.js` | Camera, and reading an open or closed hand |
| `js/names.js`, `js/save.js` | Safe file names, and saving files |

## Tests

    node --test test/*.test.js

This needs Node 22.7 or newer. The checks in `test/browser/` open real pages in headless Chrome and pair them through
the real pairing service. Set `CHROME` if Chrome is not called `google-chrome`:

    node test/browser/run.mjs       buttons only, files compared byte for byte
    node test/browser/screens.mjs   help texts, sizes, contrast, a link that breaks half way
    node test/browser/camera.mjs    hand gestures (also needs ffmpeg)
    node test/browser/big.mjs       4.6 GB, with a change of network on the way (needs 20 GB of free disk)

They leave pictures and test files in `test/browser/output/`, which can be deleted.

## Credits

`vendor/` holds an unchanged copy of [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) 1.5.0 with its
hand model (Apache License 2.0, see `vendor/mediapipe-LICENSE` and `vendor/mediapipe-NOTICE`) and `qrcode.js`, a QR code generator (its licence is at
the top of the file).
