# Paata

A music player for the browser with Telugu songs first: a new Telugu set, trending songs and new releases every day. No account or key. It has its own name, design and code, and works like the streaming apps people already know.

## Run it

    python3 -m http.server 8000     # open http://localhost:8000/paata/

It also works on GitHub Pages and can be added to a phone's home screen.

## Where the music comes from

- **Telugu songs** play from the official YouTube channels of the music labels (Aditya, Lahari, T-Series, Saregama, Mango, Junglee, Think and Tips), in YouTube's own player. YouTube may show its ads in them, and that must not be blocked or hidden. The video has to stay on screen, so it is not for playing with the phone locked.
- **Other songs** stream from [Audius](https://audius.co), an open network where artists upload music. No ads.
- **Songs on this device** are files you own. They stay in the browser and need no internet.

Telugu songs need the app to be opened from a web address (the website or localhost). YouTube refuses to play inside a file opened from disk.

## Daily update

`tools/update-telugu.mjs` reads the labels' public YouTube feeds and writes `telugu.json`. The website's GitHub workflow runs it at about 00:13 and 12:13 India time and on every push to `main`. It keeps earlier songs, so the list grows. "Trending" means views gained per day since the last update.

Each date gets its own mix of 30 Telugu songs and 30 from Audius, avoiding songs from recent mixes while there are enough. If a feed fails, the last list stays. GitHub pauses scheduled workflows after 60 days without a commit; turn it on again from the Actions tab.

To refresh by hand: `node paata/tools/update-telugu.mjs`. To change the labels, edit `LABELS` in that file. Tests: `node --test paata/test/telugu.test.mjs`.

## Functions

Home shelves, top songs, genres, search (songs, artists, playlists), liked songs, playlists, followed artists, history, queue with reorder, shuffle, repeat, similar songs when the queue ends, sleep timer, song links, lock-screen controls, keyboard keys (space, n, p, s, /), backup and restore.

Likes and playlists are saved in one browser only. Use "Download a backup" to move them.

Font: Gabarito, SIL Open Font License (`fonts/OFL.txt`).
